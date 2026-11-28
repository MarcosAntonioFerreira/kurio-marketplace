import {
  cartQuote,
  purchaseOrder,
  type CartItem,
  type OrderInput,
} from '@/contracts/checkout';
import type { Session } from '@/contracts/account';
import { httpClient } from '@/lib/http';

const visitorKey = 'kurio.checkout.visitor';
export function checkoutConfig(owner: Session | null, signal?: AbortSignal) {
  const visitor = localStorage.getItem(visitorKey) ?? crypto.randomUUID();
  localStorage.setItem(visitorKey, visitor);
  return {
    signal,
    headers: {
      'X-Kurio-Visitor': visitor,
      ...(owner ? { 'X-Kurio-Session': owner.id } : {}),
    },
  };
}
export const cartKey = (owner: Session | null) =>
  owner ? ['private', owner.user.id, owner.id, 'cart'] : ['guest-cart'];
export async function fetchCart(owner: Session | null, signal?: AbortSignal) {
  return cartQuote.parse(
    (await httpClient.get('/cart', checkoutConfig(owner, signal))).data,
  );
}
export async function putItem(
  owner: Session | null,
  item: CartItem,
  add = false,
  signal?: AbortSignal,
) {
  const config = checkoutConfig(owner, signal);
  return cartQuote.parse(
    (
      await httpClient.put('/cart/items', item, {
        ...config,
        headers: { ...config.headers, ...(add ? { 'X-Kurio-Add': '1' } : {}) },
      })
    ).data,
  );
}
export async function putCoupon(
  owner: Session | null,
  code: string,
  signal?: AbortSignal,
) {
  return cartQuote.parse(
    (
      await httpClient.put(
        '/cart/coupon',
        { code },
        checkoutConfig(owner, signal),
      )
    ).data,
  );
}
export async function submitOrder(
  owner: Session,
  input: OrderInput,
  key: string,
  signal: AbortSignal,
) {
  const config = checkoutConfig(owner, signal);
  return purchaseOrder.parse(
    (
      await httpClient.post('/orders', input, {
        ...config,
        headers: { ...config.headers, 'Idempotency-Key': key },
      })
    ).data,
  );
}
export async function fetchOrder(
  owner: Session,
  id: string,
  signal: AbortSignal,
) {
  return purchaseOrder.parse(
    (await httpClient.get('/orders/' + id, checkoutConfig(owner, signal))).data,
  );
}
