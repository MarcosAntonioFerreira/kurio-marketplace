import { simulatedCurrencies } from '@/contracts/simulated-currencies';
import Decimal from 'decimal.js';
import type {
  CartItem,
  CartQuote,
  OrderInput,
  PurchaseOrder,
} from '@/contracts/checkout';
import { getNft } from '../catalog/store';
import { walletAddressKey, type Wallet } from '@/contracts/collector';

export const couponRates: ReadonlyMap<string, string> = new Map([
  ['KURIO10', '0.1'],
  ['GENESIS20', '0.2'],
]);

type Cart = { items: CartItem[]; coupon: string };
type Attempt = {
  key: string;
  input: OrderInput;
  order: PurchaseOrder;
  due: number;
  decline: boolean;
  balanceKey?: string;
};
type State = Record<
  string,
  { cart: Cart; attempts: Attempt[]; walletFunds?: Record<string, string> }
>;
const key = 'kurio.checkout.v1';
export const sameLine = (a: CartItem, b: CartItem) =>
  a.nftId === b.nftId && a.editionId === b.editionId;
const funds = {
  ethereum: { ...simulatedCurrencies.ethereum, initial: '100' },
  polygon: { ...simulatedCurrencies.polygon, initial: '500000' },
  solana: { ...simulatedCurrencies.solana, initial: '10000' },
} as const;
export const balanceKey = (wallet: Wallet) =>
  wallet.network + ':' + walletAddressKey(wallet);
export function balance(user: string, wallet: Wallet) {
  const state = checkoutState('user:' + user);
  const identity = balanceKey(wallet);
  if (!state.walletFunds[identity]) {
    state.walletFunds[identity] = funds[wallet.network].initial;
    state.save();
  }
  return availableFunds(
    state.attempts,
    wallet.network,
    wallet.id,
    identity,
    state.walletFunds[identity],
  );
}
export function availableFunds(
  attempts: Attempt[],
  network: Wallet['network'],
  walletId: string,
  identity: string,
  openingBalance?: string,
) {
  const { currency, initial, rate } = funds[network];
  const available = attempts.reduce(
    (amount, attempt) => {
      const { order } = attempt;
      if (
        order.status !== 'confirmed' ||
        (attempt.balanceKey
          ? attempt.balanceKey !== identity
          : order.walletId !== walletId)
      )
        return amount;
      return amount.minus(
        order.quote.payment?.total ??
          new Decimal(order.quote.total).times(rate),
      );
    },
    new Decimal(openingBalance ?? initial),
  );
  return { currency, available: available.toFixed() };
}

export function checkoutState(owner: string, visitor?: string) {
  const state: State = JSON.parse(localStorage.getItem(key) ?? '{}');
  function basket(id: string) {
    return (state[id] ??= { cart: { items: [], coupon: '' }, attempts: [] });
  }
  const account = basket(owner);
  account.walletFunds ??= {};
  for (const { order, due } of account.attempts) {
    order.createdAt ??= new Date(due).toISOString();
    if (order.status === 'confirmed' && !order.confirmedAt)
      order.confirmedAt = new Date(due).toISOString();
  }
  const save = () => localStorage.setItem(key, JSON.stringify(state));
  if (visitor && visitor !== owner && state[visitor]) {
    const guest = basket(visitor);
    for (const item of guest.cart.items) {
      const existing = account.cart.items.find((line) => sameLine(line, item));
      const available = maximum(item);
      if (existing)
        existing.quantity = Math.max(
          existing.quantity,
          Math.min(existing.quantity + item.quantity, available),
        );
      else if (available > 0)
        account.cart.items.push({
          ...item,
          quantity: Math.min(item.quantity, available),
        });
    }
    account.cart.coupon ||= guest.cart.coupon;
    delete state[visitor];
    save();
  }
  return { ...account, walletFunds: account.walletFunds, save };
}

export function resetCheckout() {
  localStorage.removeItem(key);
  for (const storageKey of Object.keys(sessionStorage)) {
    if (storageKey.startsWith('kurio.order.attempt.')) {
      sessionStorage.removeItem(storageKey);
    }
  }
}

export function maximum(item: CartItem) {
  const edition = getNft(item.nftId)?.editions.find(
    (entry) => entry.id === item.editionId,
  );
  return edition
    ? Math.min(edition.availableQuantity, edition.purchaseLimit)
    : 0;
}

export function quote(cart: Cart): CartQuote {
  const lines = cart.items.flatMap((item) => {
    const nft = getNft(item.nftId);
    const edition = nft?.editions.find((entry) => entry.id === item.editionId);
    if (!nft || !edition) return [];
    return [
      {
        ...item,
        name: nft.name,
        image: nft.image,
        edition: edition.label,
        network: nft.network,
        collection: nft.collection,
        price: edition.unitPriceEth,
        maximum: maximum(item),
        version: nft.version,
      },
    ];
  });
  const subtotal = lines.reduce(
    (sum, line) => sum.plus(new Decimal(line.price).times(line.quantity)),
    new Decimal(0),
  );
  const discount = subtotal
    .times(couponRates.get(cart.coupon) ?? '0')
    .toDecimalPlaces(18);
  const fee = new Decimal(lines.length ? '0.005' : '0');
  const revision = JSON.stringify([
    cart.coupon,
    lines.map(({ nftId, editionId, quantity, version }) => [
      nftId,
      editionId,
      quantity,
      version,
    ]),
    fee.toFixed(),
  ]);
  const total = subtotal.minus(discount).plus(fee);
  const network = lines[0]?.network;
  const denomination =
    network && lines.every((line) => line.network === network)
      ? funds[network]
      : undefined;
  const convert = (amount: Decimal) =>
    amount
      .times(denomination?.rate ?? '1')
      .toDecimalPlaces(18)
      .toFixed();
  return {
    lines,
    coupon: cart.coupon,
    subtotal: subtotal.toFixed(),
    discount: discount.toFixed(),
    fee: fee.toFixed(),
    total: total.toFixed(),
    payment: denomination && {
      currency: denomination.currency,
      subtotal: convert(subtotal),
      discount: convert(discount),
      fee: convert(fee),
      total: convert(total),
    },
    revision,
  };
}
