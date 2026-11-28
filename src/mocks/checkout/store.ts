import Decimal from 'decimal.js';
import type {
  CartItem,
  CartQuote,
  OrderInput,
  PurchaseOrder,
} from '@/contracts/checkout';
import { getNft } from '../catalog/store';

type Cart = { items: CartItem[]; coupon: string };
type Attempt = {
  key: string;
  input: OrderInput;
  order: PurchaseOrder;
  due: number;
  decline: boolean;
};
type State = Record<string, { cart: Cart; attempts: Attempt[] }>;
const key = 'kurio.checkout.v1';
export const sameLine = (a: CartItem, b: CartItem) =>
  a.nftId === b.nftId && a.editionId === b.editionId;

export function checkoutState(owner: string, visitor?: string) {
  const state: State = JSON.parse(localStorage.getItem(key) ?? '{}');
  function basket(id: string) {
    return (state[id] ??= { cart: { items: [], coupon: '' }, attempts: [] });
  }
  const account = basket(owner);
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
  return { ...account, save };
}

export function resetCheckout() {
  localStorage.removeItem(key);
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
  const discount =
    cart.coupon === 'KURIO10'
      ? subtotal.times('0.1').toDecimalPlaces(18)
      : new Decimal(0);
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
  return {
    lines,
    coupon: cart.coupon,
    subtotal: subtotal.toFixed(),
    discount: discount.toFixed(),
    fee: fee.toFixed(),
    total: subtotal.minus(discount).plus(fee).toFixed(),
    revision,
  };
}
