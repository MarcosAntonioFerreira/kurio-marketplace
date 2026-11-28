import { z } from 'zod';
import { eth, nftDetail } from './catalog';

export const cartItem = z.object({
  nftId: z.string().regex(/^\d{3}$/),
  editionId: z.string().min(1),
  quantity: z.number().int().min(0).max(999),
});
export const provider = z.enum([
  'WalletConnect',
  'MetaMask',
  'Coinbase Wallet',
  'Phantom',
]);
export const paymentCurrency = z.enum(['ETH', 'POL', 'SOL']);
export const paymentAmounts = z.object({
  currency: paymentCurrency,
  subtotal: eth,
  discount: eth,
  fee: eth,
  total: eth,
});
const line = cartItem.extend({
  name: z.string(),
  image: nftDetail.shape.image,
  edition: z.string(),
  network: nftDetail.shape.network,
  price: eth,
  maximum: z.number().int().nonnegative(),
  version: z.number().int(),
  collection: nftDetail.shape.collection.optional(),
});
export const cartQuote = z.object({
  lines: line.array(),
  coupon: z.string(),
  subtotal: eth,
  discount: eth,
  fee: eth,
  total: eth,
  revision: z.string(),
  payment: paymentAmounts.optional(),
  funding: z
    .array(
      z.object({
        walletId: z.string(),
        available: z.string(),
        remaining: z.string(),
      }),
    )
    .optional(),
});
export const orderInput = z.object({
  revision: z.string(),
  walletId: z.string(),
  provider,
});
export const purchaseOrder = z.object({
  id: z.uuid(),
  version: z.number().int().positive(),
  status: z.enum(['pending', 'confirmed', 'declined']),
  quote: cartQuote,
  walletId: z.string(),
  provider,
  transaction: z.string().nullable(),
  confirmedAt: z.iso.datetime().optional(),
  createdAt: z.iso.datetime().optional(),
});
export const collectionEntries = z.array(
  line
    .pick({
      nftId: true,
      editionId: true,
      name: true,
      image: true,
      edition: true,
      network: true,
      collection: true,
      quantity: true,
    })
    .extend({ quantity: z.number().int().positive() }),
);
export const orderUpdated = z.object({
  eventId: z.string(),
  orderId: z.uuid(),
  version: z.number().int().positive(),
});
export type CartItem = z.infer<typeof cartItem>;
export type CartQuote = z.infer<typeof cartQuote>;
export type OrderInput = z.infer<typeof orderInput>;
export type PurchaseOrder = z.infer<typeof purchaseOrder>;
export type OrderUpdated = z.infer<typeof orderUpdated>;
