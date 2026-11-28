import { NativePrice } from '@/features/catalog/native-price';
import axios from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { io } from 'socket.io-client';
import type { Session } from '@/contracts/account';
import { networks, normalizeCatalogSearch } from '@/contracts/catalog';
import {
  orderUpdated,
  type CartQuote,
  type OrderInput,
} from '@/contracts/checkout';
import { Button } from '@/components/ui/button';
import { accountMessage, unauthorized } from '@/features/account/account-api';
import { fetchWallets } from '@/features/account/collector-api';
import { collectorKey } from '@/features/account/collector-query';
import {
  isCurrentSession,
  replaceSession,
  trackPrivateRequest,
  useSession,
} from '@/features/account/session';
import { CatalogHeader, MobileDock } from '@/features/catalog/home-composition';
import { useCatalogRealtime } from '@/features/catalog/catalog-realtime';
import { cartKey, fetchOrder, putCoupon, putItem, submitOrder } from './api';
import { useCartQuery } from './basket';
import { useCartAction } from './cart-actions';
import { OrderReceipt } from './order-receipt';

function useBasket(owner: Session | null, ready = true) {
  const client = useQueryClient();
  const notice = useCatalogRealtime(() => {
    if (!owner || isCurrentSession(client, owner))
      void client.invalidateQueries({ queryKey: cartKey(owner) });
  });
  const query = useCartQuery(owner, ready);
  return { ...query, notice };
}
function Layout({
  children,
  title,
  back,
  dock = false,
}: {
  children: ReactNode;
  title: string;
  back: 'home' | 'cart';
  dock?: boolean;
}) {
  return (
    <>
      <CatalogHeader detail>{null}</CatalogHeader>
      <main className="container-kurio purchase-page">
        <div className="purchase-heading">
          {back === 'cart' ? (
            <Link
              className="purchase-back"
              to="/carrinho"
              aria-label="Voltar ao carrinho"
            >
              ‹
            </Link>
          ) : (
            <Link
              className="purchase-back"
              to="/"
              search={normalizeCatalogSearch({})}
              aria-label="Voltar à Home"
            >
              ‹
            </Link>
          )}
          <h1>{title}</h1>
        </div>
        {children}
      </main>
      {dock && <MobileDock />}
    </>
  );
}
function Summary({
  quote,
  payment = false,
}: {
  quote: CartQuote;
  payment?: boolean;
}) {
  const amounts = payment ? quote.payment : undefined;
  const currency = amounts?.currency ?? 'ETH';
  return (
    <dl className="purchase-totals">
      <div>
        <dt>Subtotal</dt>
        <dd>
          {amounts?.subtotal ?? quote.subtotal} {currency}
        </dd>
      </div>
      <div>
        <dt>Desconto</dt>
        <dd>
          {amounts?.discount ?? quote.discount} {currency}
        </dd>
      </div>
      <div>
        <dt>Taxa de rede</dt>
        <dd>
          {amounts?.fee ?? quote.fee} {currency}
        </dd>
      </div>
      <div className="purchase-total">
        <dt>Total:</dt>
        <dd>
          {amounts?.total ?? quote.total} {currency}
        </dd>
      </div>
      {amounts && currency !== 'ETH' && (
        <div>
          <dt>Equivalente em ETH</dt>
          <dd>{quote.total} ETH</dd>
        </div>
      )}
    </dl>
  );
}
function Loading() {
  return (
    <div
      className="purchase-skeleton"
      role="status"
      aria-label="Carregando resumo"
    />
  );
}

export function CartPage() {
  const { data: session } = useSession();
  const owner = session ?? null;
  const basket = useBasket(owner, session !== undefined);
  const mutation = useCartAction(owner);
  const [coupon, setCoupon] = useState('');
  const data = basket.data;
  const invalid = data?.lines.some((line) => line.quantity > line.maximum);
  const mixed =
    data && new Set(data.lines.map(({ network }) => network)).size > 1;
  return (
    <Layout title="Carrinho de NFTs" back="home" dock>
      {basket.notice && <p role="status">{basket.notice} Revise o carrinho.</p>}
      {basket.isError && (
        <p role="alert">
          {basket.isRefetchError
            ? 'Não foi possível atualizar a cotação. Exibindo os últimos valores disponíveis.'
            : 'Falha ao consultar carrinho.'}{' '}
          <button onClick={() => void basket.refetch()}>
            Tentar novamente
          </button>
        </p>
      )}
      {mutation.isError && (
        <p role="alert">
          {accountMessage(
            mutation.error,
            'Não foi possível atualizar o carrinho.',
          )}
        </p>
      )}
      {basket.isPending && <Loading />}
      {data && !data.lines.length && <p>Seu carrinho está vazio.</p>}
      {data && data.lines.length > 0 && (
        <div className="cart-layout">
          <ul className="cart-lines">
            {data.lines.map((line) => {
              const write = (quantity: number) =>
                mutation.mutate((signal) =>
                  putItem(
                    owner,
                    { nftId: line.nftId, editionId: line.editionId, quantity },
                    false,
                    signal,
                  ),
                );
              return (
                <li
                  className="purchase-card cart-line"
                  key={line.nftId + ':' + line.editionId}
                >
                  <img src={line.image.url} alt={line.image.alt} />
                  <div>
                    <Link to="/nfts/$id" params={{ id: line.nftId }}>
                      {line.name}
                    </Link>
                    <p>
                      {line.edition} · {line.price} ETH
                      <NativePrice amount={line.price} network={line.network} />
                    </p>
                    {line.quantity > line.maximum && (
                      <p role="status">Disponibilidade atual: {line.maximum}</p>
                    )}
                    <div className="cart-controls">
                      <button
                        disabled={mutation.isPending || line.quantity <= 1}
                        onClick={() =>
                          write(
                            Math.max(
                              0,
                              Math.min(line.quantity - 1, line.maximum),
                            ),
                          )
                        }
                        aria-label={'Diminuir quantidade de ' + line.name}
                      >
                        −
                      </button>
                      <output aria-label={'Quantidade de ' + line.name}>
                        {line.quantity}
                      </output>
                      <button
                        disabled={
                          mutation.isPending || line.quantity >= line.maximum
                        }
                        onClick={() => write(line.quantity + 1)}
                        aria-label={'Aumentar quantidade de ' + line.name}
                      >
                        +
                      </button>
                      <button
                        disabled={mutation.isPending}
                        onClick={() => write(0)}
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <section className="purchase-card cart-summary">
            <h2>Resumo do pedido</h2>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                mutation.mutate((signal) =>
                  putCoupon(owner, coupon.trim().toUpperCase(), signal),
                );
              }}
            >
              <label htmlFor="coupon">Cupom</label>
              <div className="cart-controls">
                <input
                  id="coupon"
                  value={coupon}
                  onChange={(event) => setCoupon(event.target.value)}
                />
                <Button
                  variant="outline"
                  disabled={!coupon.trim() || mutation.isPending}
                >
                  Aplicar
                </Button>
              </div>
            </form>
            {data.coupon && (
              <p>
                <span role="status">Cupom {data.coupon} aplicado.</span>{' '}
                <button
                  disabled={mutation.isPending}
                  onClick={() =>
                    mutation.mutate((signal) => putCoupon(owner, '', signal))
                  }
                >
                  Remover cupom
                </button>
              </p>
            )}
            <Summary quote={data} />
            {mixed ? (
              <p role="status">Separe os itens por rede para continuar.</p>
            ) : invalid ? (
              <p role="status">Ajuste os itens indisponíveis para continuar.</p>
            ) : basket.isError || basket.isFetching ? (
              <Button disabled className="purchase-cta">
                Continuar para pagamento
              </Button>
            ) : (
              <Link className="purchase-cta" to="/pagamento">
                Continuar para pagamento
              </Link>
            )}
          </section>
        </div>
      )}
    </Layout>
  );
}

export function ProtectedPurchase({
  children,
  path,
}: {
  children: (owner: Session) => ReactNode;
  path: '/pagamento' | '/pedidos/';
}) {
  const { data: owner, isError, refetch } = useSession();
  const location = useRouterState({ select: (state) => state.location });
  const navigate = useNavigate();
  useEffect(() => {
    if (
      owner === null &&
      (location.pathname === path ||
        (path.endsWith('/') && location.pathname.startsWith(path)))
    )
      void navigate({
        to: '/login',
        search: { next: location.href },
        replace: true,
      });
  }, [owner, path, location, navigate]);
  if (isError)
    return (
      <main className="container-kurio">
        <p role="alert">Erro ao consultar sessão.</p>
        <button onClick={() => void refetch()}>Tentar novamente</button>
      </main>
    );
  return owner ? <div key={owner.id}>{children(owner)}</div> : <Loading />;
}

type PendingAttempt = { key: string; input: OrderInput };
const attemptKey = (owner: Session) => 'kurio.order.attempt.' + owner.user.id;

export function PaymentPage({ owner }: { owner: Session }) {
  const basket = useBasket(owner);
  const navigate = useNavigate();
  const client = useQueryClient();
  const wallets = useQuery({
    queryKey: collectorKey(owner, 'wallets'),
    queryFn: ({ signal }) => fetchWallets(owner, signal),
  });
  const [walletId, setWalletId] = useState('');
  const data = basket.data;
  const network = data?.lines[0]?.network;
  const mixed = Boolean(
    network && data?.lines.some((line) => line.network !== network),
  );
  const choices = mixed
    ? []
    : (wallets.data ?? []).filter((wallet) => wallet.network === network);
  const selectedWallet =
    choices.find((wallet) => wallet.id === walletId) ??
    choices.find((wallet) => wallet.role === 'primary') ??
    choices[0];
  const selectedProvider =
    selectedWallet?.provider === 'Coinbase'
      ? 'Coinbase Wallet'
      : selectedWallet?.provider;
  const [disconnected, setDisconnected] = useState(false);
  const displayedRevision = useRef<string | undefined>(undefined);
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState<PendingAttempt | null>(() => {
    const stored = sessionStorage.getItem(attemptKey(owner));
    return stored ? (JSON.parse(stored) as PendingAttempt) : null;
  });
  const busy = useRef(false);
  const currentRevision = basket.data?.revision;
  useEffect(() => {
    displayedRevision.current ??= currentRevision;
  }, [currentRevision]);
  const mutation = useMutation({
    mutationKey: ['private', owner.user.id, owner.id, 'submit-order'],
    mutationFn: async (entry: PendingAttempt) => {
      const controller = new AbortController();
      const untrack = trackPrivateRequest(owner, controller);
      try {
        return await submitOrder(
          owner,
          entry.input,
          entry.key,
          controller.signal,
        );
      } finally {
        untrack();
      }
    },
  });
  function store(entry: PendingAttempt | null) {
    setAttempt(entry);
    if (entry) sessionStorage.setItem(attemptKey(owner), JSON.stringify(entry));
    else sessionStorage.removeItem(attemptKey(owner));
  }
  async function confirm() {
    if (busy.current || !basket.data || !isCurrentSession(client, owner))
      return;
    busy.current = true;
    mutation.reset();
    try {
      let entry = attempt;
      if (!entry) {
        if (!selectedWallet || !selectedProvider || disconnected) return;
        const revision = basket.data.revision;
        const fresh = await basket.refetch();
        if (!isCurrentSession(client, owner)) return;
        if (fresh.isError || !fresh.data) return;
        if (
          fresh.data.revision !== (displayedRevision.current ?? revision) ||
          fresh.data.revision !== revision
        ) {
          displayedRevision.current = fresh.data.revision;
          setNotice('A cotação mudou. Revise os valores e confirme novamente.');
          return;
        }
        entry = {
          key: crypto.randomUUID(),
          input: {
            revision,
            walletId: selectedWallet.id,
            provider: selectedProvider,
          },
        };
        store(entry);
      }
      const order = await mutation.mutateAsync(entry);
      if (!isCurrentSession(client, owner)) return;
      await navigate({ to: '/pedidos/$id', params: { id: order.id } });
      store(null);
    } catch (error) {
      if (!isCurrentSession(client, owner)) return;
      if (unauthorized(error)) replaceSession(client, null, owner);
      else if (
        axios.isAxiosError(error) &&
        error.response &&
        error.response.status < 500
      ) {
        store(null);
        const fresh = await basket.refetch();
        if (fresh.data && fresh.data.revision !== displayedRevision.current) {
          displayedRevision.current = fresh.data.revision;
          setNotice('A cotação mudou. Revise os valores e confirme novamente.');
        }
      }
    } finally {
      busy.current = false;
    }
  }
  const valid =
    data?.lines.length &&
    !mixed &&
    data.lines.every((line) => line.quantity <= line.maximum);
  const compatible = !!selectedWallet && !disconnected;
  const funding = data?.funding?.find(
    ({ walletId }) => walletId === selectedWallet?.id,
  );
  return (
    <Layout title="Pagamento com carteira" back="cart">
      <div className="payment-layout">
        <div>
          <fieldset disabled={!!attempt || mutation.isPending}>
            <legend>Carteira conectada</legend>
            <button
              className="payment-switch"
              type="button"
              aria-label={
                choices.length > 1 ? 'Trocar carteira' : 'Desconectar carteira'
              }
              disabled={!selectedWallet || disconnected}
              onClick={() => setDisconnected(true)}
            >
              {choices.length > 1 ? 'Trocar carteira' : 'Desconectar'}
            </button>
            {wallets.isPending && <Loading />}
            {wallets.isError && (
              <p role="alert">
                Erro ao consultar carteiras.{' '}
                <button onClick={() => void wallets.refetch()}>
                  Tentar novamente
                </button>
              </p>
            )}
            {wallets.data && !mixed && network && choices.length === 0 && (
              <p>
                Cadastre uma carteira para continuar.{' '}
                <Link to="/carteiras">Gerenciar carteiras</Link>
              </p>
            )}
            {choices.map((wallet) => (
              <label className="purchase-card wallet-choice" key={wallet.id}>
                <input
                  type="radio"
                  name="wallet"
                  value={wallet.id}
                  checked={!disconnected && wallet.id === selectedWallet?.id}
                  onChange={() => {
                    setWalletId(wallet.id);
                    setDisconnected(false);
                  }}
                />
                <span>
                  <strong>{wallet.nickname}</strong>
                  <small>{wallet.ens || wallet.address}</small>
                  <small>Rede {networks[wallet.network]}</small>
                </span>
              </label>
            ))}
          </fieldset>
          <fieldset disabled={!!attempt || mutation.isPending}>
            <legend>Carteira e rede</legend>
            {selectedProvider && !disconnected && (
              <label className="purchase-card provider-choice">
                <span className="provider-mark" aria-hidden="true">
                  {selectedProvider[0]}
                </span>
                {selectedProvider}
                <input type="radio" name="provider" checked readOnly />
              </label>
            )}
          </fieldset>
        </div>
        <section className="payment-review">
          <p>
            {owner.user.name} · {owner.user.email}
          </p>
          {disconnected && (
            <p role="status">
              Carteira desconectada. Selecione uma carteira para continuar.
            </p>
          )}
          {basket.isPending && <Loading />}
          {basket.isError && (
            <p role="alert">
              {basket.isRefetchError
                ? 'Não foi possível atualizar a cotação. Exibindo os últimos valores disponíveis.'
                : 'Falha na cotação.'}{' '}
              <button onClick={() => void basket.refetch()}>
                Tentar novamente
              </button>
            </p>
          )}
          {data && <Summary quote={data} payment />}
          {mixed && (
            <p role="status">
              Separe os itens por rede no carrinho para continuar.
            </p>
          )}
          {selectedWallet?.balance && compatible && (
            <p>
              Saldo simulado:{' '}
              {funding?.available ?? selectedWallet.balance.available}{' '}
              {selectedWallet.balance.currency}
            </p>
          )}
          {funding && compatible && data?.payment && (
            <p>
              Saldo estimado: {funding.remaining} {data.payment.currency}
            </p>
          )}
          {walletId && !compatible && !disconnected && (
            <p role="status">Selecione uma carteira da rede dos itens.</p>
          )}
          {data && !valid && (
            <p role="status">Revise a disponibilidade no carrinho.</p>
          )}
          {(basket.notice || notice) && (
            <p role="status">
              {basket.notice} {notice}
            </p>
          )}
          {mutation.isError && (
            <p role="alert">
              {accountMessage(
                mutation.error,
                'Não recebemos a resposta. Retome a mesma tentativa.',
              )}
            </p>
          )}
          <Button
            className="purchase-cta"
            disabled={
              mutation.isPending ||
              basket.isFetching ||
              (!attempt && (!valid || !compatible || basket.isError))
            }
            onClick={() => void confirm()}
          >
            {attempt && !mutation.isPending
              ? 'Retomar pedido'
              : mutation.isPending
                ? 'Enviando…'
                : 'Confirmar compra'}
          </Button>
        </section>
      </div>
    </Layout>
  );
}

export function OrderPage({ owner, id }: { owner: Session; id: string }) {
  const client = useQueryClient();
  const key = ['private', owner.user.id, owner.id, 'order', id];
  const order = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) => {
      try {
        return await fetchOrder(owner, id, signal);
      } catch (error) {
        if (unauthorized(error)) replaceSession(client, null, owner);
        throw error;
      }
    },
    refetchInterval: (query) =>
      query.state.data?.status === 'pending' ? 4000 : false,
  });
  useEffect(() => {
    const socket = io({
      transports: ['websocket'],
      reconnectionDelay: 500,
      autoConnect: false,
    });
    let version = 0;
    const reconcile = () => {
      if (isCurrentSession(client, owner))
        void client.invalidateQueries({
          queryKey: ['private', owner.user.id, owner.id, 'order', id],
        });
    };
    socket.on('connect', () => {
      socket.emit('orders.subscribe', owner.id);
      reconcile();
    });
    socket.on('order.updated', (payload: unknown) => {
      const event = orderUpdated.safeParse(payload);
      if (
        !event.success ||
        event.data.orderId !== id ||
        event.data.version <= version
      )
        return;
      version = event.data.version;
      reconcile();
    });
    socket.connect();
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [client, id, owner]);
  useEffect(() => {
    if (order.data?.status === 'confirmed') {
      void client.invalidateQueries({ queryKey: cartKey(owner) });
      void client.invalidateQueries({
        queryKey: collectorKey(owner, 'wallets'),
      });
      for (const resource of ['orders', 'collection'])
        void client.invalidateQueries({
          queryKey: ['private', owner.user.id, owner.id, resource],
        });
    }
  }, [client, order.data?.status, owner]);
  const data = order.data;
  if (data?.status === 'confirmed') return <OrderReceipt order={data} />;
  return (
    <Layout title="Pedido" back="cart">
      {order.isPending && <Loading />}
      {order.isError && (
        <p role="alert">
          {accountMessage(order.error, 'Erro ao carregar pedido.')}{' '}
          <button onClick={() => void order.refetch()}>Tentar novamente</button>
        </p>
      )}
      <div role="status" aria-atomic="true">
        {data?.status === 'pending' && 'Pedido em processamento…'}
        {data?.status === 'declined' &&
          'Pagamento recusado. Seus itens continuam no carrinho.'}
      </div>
      {data?.status === 'declined' && (
        <section>
          <Link to="/pagamento">Voltar ao pagamento</Link>
        </section>
      )}
    </Layout>
  );
}
