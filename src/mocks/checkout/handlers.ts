import Decimal from 'decimal.js';
import { http, HttpResponse } from 'msw';
import { cartItem, orderInput, type OrderUpdated } from '@/contracts/checkout';
import { authorizedSession, getWallets } from '../account/store';
import { getNft } from '../catalog/store';
import {
  checkoutState,
  availableFunds,
  balance,
  balanceKey,
  couponRates,
  maximum,
  quote,
  sameLine,
  resetCheckout,
} from './store';

const fail = (status: number, message: string, code = 'CHECKOUT_' + status) =>
  HttpResponse.json({ code, message }, { status });
let scenario = 'success';
let failNextCart = false;
const timers = new Set<ReturnType<typeof setTimeout>>();

function cartOwner(request: Request) {
  const visitor = request.headers.get('X-Kurio-Visitor');
  const guest =
    visitor && /^[a-f\d-]{36}$/.test(visitor) ? 'guest:' + visitor : undefined;
  const owner = authorizedSession(request);
  if (owner) return checkoutState('user:' + owner.user.id, guest);
  return !request.headers.has('X-Kurio-Session') && guest
    ? checkoutState(guest)
    : null;
}

export function checkoutHandlers(
  publish: (user: string, event: OrderUpdated) => void,
) {
  let latest: { user: string; event: OrderUpdated } | undefined;
  function settle(user: string, id: string) {
    const state = checkoutState('user:' + user);
    const attempt = state.attempts.find(({ order }) => order.id === id);
    if (
      !attempt ||
      attempt.order.status !== 'pending' ||
      Date.now() < attempt.due
    )
      return;
    const { order } = attempt;
    const current = quote(state.cart);
    const network = order.quote.lines[0]?.network;
    const hasFunds =
      !attempt.balanceKey ||
      !network ||
      !order.quote.payment ||
      new Decimal(
        availableFunds(
          state.attempts,
          network,
          order.walletId,
          attempt.balanceKey,
          state.walletFunds[attempt.balanceKey],
        ).available,
      ).gte(order.quote.payment.total);
    const accepted =
      hasFunds &&
      !attempt.decline &&
      current.coupon === order.quote.coupon &&
      order.quote.lines.every((purchased) =>
        current.lines.some(
          (line) =>
            sameLine(line, purchased) &&
            line.version === purchased.version &&
            line.quantity >= purchased.quantity &&
            line.maximum >= purchased.quantity,
        ),
      );
    order.status = accepted ? 'confirmed' : 'declined';
    order.version++;
    if (accepted) {
      order.transaction = 'KURIO-' + order.id;
      order.confirmedAt = new Date(attempt.due).toISOString();
      for (const purchased of order.quote.lines) {
        const line = state.cart.items.find((entry) =>
          sameLine(entry, purchased),
        );
        if (line) line.quantity -= purchased.quantity;
      }
      state.cart.items = state.cart.items.filter(
        ({ quantity }) => quantity > 0,
      );
    }
    state.save();
    const event = {
      eventId: order.id + ':' + order.version,
      orderId: id,
      version: order.version,
    };
    latest = { user, event };
    publish(user, event);
  }

  return [
    http.get('/api/orders', ({ request }) => {
      const owner = authorizedSession(request);
      if (!owner) return fail(401, 'Sessão inválida.');
      const key = 'user:' + owner.user.id;
      for (const { order } of checkoutState(key).attempts)
        settle(owner.user.id, order.id);
      return HttpResponse.json(
        checkoutState(key)
          .attempts.map(({ order }) => order)
          .reverse(),
      );
    }),
    http.get('/api/collection', ({ request }) => {
      const owner = authorizedSession(request);
      if (!owner) return fail(401, 'Sessão inválida.');
      const key = 'user:' + owner.user.id;
      const attempts = checkoutState(key).attempts;
      for (const { order } of attempts) settle(owner.user.id, order.id);
      const entries = new Map<
        string,
        (typeof attempts)[number]['order']['quote']['lines'][number]
      >();
      for (const { order } of checkoutState(key).attempts) {
        if (order.status !== 'confirmed') continue;
        for (const line of order.quote.lines) {
          const id = line.nftId + ':' + line.editionId;
          entries.set(id, {
            ...line,
            collection: line.collection ?? getNft(line.nftId)?.collection,
            quantity: (entries.get(id)?.quantity ?? 0) + line.quantity,
          });
        }
      }
      return HttpResponse.json([...entries.values()]);
    }),
    http.get('/api/cart', async ({ request }) => {
      if (failNextCart) {
        failNextCart = false;
        return fail(503, 'Carrinho temporariamente indisponível.');
      }
      const state = cartOwner(request);
      if (!state) return fail(401, 'Sessão inválida.');
      const snapshot = quote(state.cart);
      const owner = authorizedSession(request);
      if (!owner || !snapshot.payment) return HttpResponse.json(snapshot);
      const wallets = await getWallets(owner);
      if (authorizedSession(request)?.id !== owner.id)
        return fail(401, 'Sessão inválida.');
      const funding = wallets
        .filter((wallet) => wallet.network === snapshot.lines[0]?.network)
        .map((wallet) => {
          const { available } = balance(owner.user.id, wallet);
          return {
            walletId: wallet.id,
            available,
            remaining: new Decimal(available)
              .minus(snapshot.payment!.total)
              .toFixed(),
          };
        });
      return HttpResponse.json({ ...snapshot, funding });
    }),
    http.put('/api/cart/items', async ({ request }) => {
      const input = cartItem.safeParse(await request.json().catch(() => null));
      const state = cartOwner(request);
      if (!state) return fail(401, 'Sessão inválida.');
      if (!input.success) return fail(400, 'Item inválido.');
      const item = input.data;
      const previous = state.cart.items.find((entry) => sameLine(entry, item));
      const quantity =
        item.quantity +
        (request.headers.get('X-Kurio-Add') ? (previous?.quantity ?? 0) : 0);
      if (quantity > maximum(item))
        return fail(409, 'Quantidade acima da disponibilidade.');
      state.cart.items = state.cart.items.filter(
        (entry) => !sameLine(entry, item),
      );
      if (quantity) state.cart.items.push({ ...item, quantity });
      state.save();
      return HttpResponse.json(quote(state.cart));
    }),
    http.put('/api/cart/coupon', async ({ request }) => {
      const { code } = ((await request.json().catch(() => null)) ?? {}) as {
        code?: string;
      };
      const state = cartOwner(request);
      if (!state) return fail(401, 'Sessão inválida.');
      if (code === 'EXPIRED10' || code === 'EXPIRADO')
        return fail(422, 'Cupom expirado.');
      if (code !== '' && (typeof code !== 'string' || !couponRates.has(code)))
        return fail(422, 'Cupom inválido.');
      state.cart.coupon = code;
      state.save();
      return HttpResponse.json(quote(state.cart));
    }),
    http.post('/api/orders', async ({ request }) => {
      const input = orderInput.safeParse(
        await request.json().catch(() => null),
      );
      const owner = authorizedSession(request);
      if (!owner) return fail(401, 'Sessão inválida.');
      const key = request.headers.get('Idempotency-Key');
      if (!input.success || !key) return fail(400, 'Tentativa inválida.');
      const wallets = await getWallets(owner);
      if (authorizedSession(request)?.id !== owner.id)
        return fail(401, 'Sessão inválida.');
      const state = cartOwner(request)!;
      const existing = state.attempts.find((attempt) => attempt.key === key);
      if (existing) {
        if (JSON.stringify(existing.input) !== JSON.stringify(input.data))
          return fail(409, 'Chave já utilizada para outra tentativa.');
        settle(owner.user.id, existing.order.id);
        return HttpResponse.json(
          checkoutState('user:' + owner.user.id).attempts.find(
            (attempt) => attempt.key === key,
          )?.order,
        );
      }
      if (state.attempts.some(({ order }) => order.status === 'pending'))
        return fail(409, 'Já existe um pedido em processamento.');
      const snapshot = quote(state.cart);
      if (
        snapshot.revision !== input.data.revision ||
        !snapshot.lines.length ||
        snapshot.lines.some((line) => line.quantity > line.maximum)
      )
        return fail(
          409,
          'A cotação mudou. Revise os valores e a disponibilidade.',
        );
      const wallet = wallets?.find(({ id }) => id === input.data.walletId);
      if (
        !wallet ||
        snapshot.lines.some(({ network }) => network !== wallet.network)
      )
        return fail(422, 'Selecione uma carteira da rede dos itens.');
      const configuredProvider =
        wallet.provider === 'Coinbase' ? 'Coinbase Wallet' : wallet.provider;
      if (input.data.provider !== configuredProvider)
        return fail(422, 'Use o provedor cadastrado na carteira.');
      if (
        !snapshot.payment ||
        new Decimal(
          availableFunds(
            state.attempts,
            wallet.network,
            wallet.id,
            balanceKey(wallet),
            state.walletFunds[balanceKey(wallet)],
          ).available,
        ).lt(snapshot.payment.total)
      )
        return fail(
          422,
          'Saldo simulado insuficiente para esta compra.',
          'INSUFFICIENT_FUNDS',
        );
      if (scenario === 'offline')
        return fail(503, 'A conexão com a carteira está indisponível.');
      const order = {
        ...input.data,
        id: crypto.randomUUID(),
        quote: snapshot,
        status: 'pending',
        version: 1,
        transaction: null,
        createdAt: new Date().toISOString(),
      } as const;
      const delay = scenario === 'slow' ? 4500 : 1200;
      state.attempts.push({
        key,
        input: input.data,
        order,
        due: Date.now() + delay,
        decline: scenario === 'decline',
        balanceKey: balanceKey(wallet),
      });
      state.save();
      const timer = setTimeout(() => {
        timers.delete(timer);
        settle(owner.user.id, order.id);
      }, delay);
      timers.add(timer);
      if (scenario === 'timeout') return HttpResponse.error();
      return HttpResponse.json(order, { status: 201 });
    }),
    http.get('/api/orders/:id', ({ request, params }) => {
      const owner = authorizedSession(request);
      if (!owner) return fail(401, 'Sessão inválida.');
      const id = String(params.id);
      settle(owner.user.id, id);
      const order = checkoutState('user:' + owner.user.id).attempts.find(
        (entry) => entry.order.id === id,
      )?.order;
      return order
        ? HttpResponse.json(order)
        : fail(404, 'Pedido não encontrado.');
    }),
    http.post('/api/mock/checkout', async ({ request }) => {
      const { type } = (await request.json()) as { type: string };
      if (type === 'reset') {
        timers.forEach(clearTimeout);
        timers.clear();
        resetCheckout();
        scenario = 'success';
        failNextCart = false;
        latest = undefined;
      } else if (type === 'duplicate' || type === 'old') {
        if (latest) {
          const { user, event } = latest;
          publish(
            user,
            type === 'duplicate'
              ? event
              : {
                  ...event,
                  eventId: event.orderId + ':old',
                  version: Math.max(1, event.version - 1),
                },
          );
        }
      } else if (type === 'fail-cart') {
        failNextCart = true;
      } else if (
        ['success', 'slow', 'decline', 'timeout', 'offline'].includes(type)
      )
        scenario = type;
      else return fail(400, 'Cenário inválido.');
      return new HttpResponse(null, { status: 204 });
    }),
  ];
}
