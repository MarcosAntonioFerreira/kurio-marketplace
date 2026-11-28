import Decimal from 'decimal.js';
import { z } from 'zod';

export const categories = {
  'arte-digital': 'Arte digital',
  fotografia: 'Fotografia',
  musica: 'Música',
  'arte-3d': 'Arte 3D',
  colecionaveis: 'Colecionáveis',
  generativa: 'Generativa',
  jogos: 'Jogos',
  assinaturas: 'Assinaturas',
  utilidade: 'Utilidade',
};
export const networks = {
  ethereum: 'Ethereum',
  polygon: 'Polygon',
  solana: 'Solana',
};
export const collections = {
  'kurio-apes': 'Kurio Apes',
  'kurio-studio': 'Kurio Studio',
};

export const eth = z.string().regex(/^\d{1,12}(?:\.\d{1,18})?$/);
const id = z.string().regex(/^\d{3}$/);
const positiveInt = z.number().int().positive();
const image = z.object({
  url: z.string().startsWith('/assets/'),
  width: positiveInt,
  height: positiveInt,
  alt: z.string(),
});
const edition = z.object({
  id: z.string(),
  label: z.string(),
  unitPriceEth: eth,
  availableQuantity: z.number().int().nonnegative(),
  purchaseLimit: positiveInt,
});

export const nftSummary = z.object({
  id,
  name: z.string(),
  image,
  category: z.enum(categoriesKeys()),
  collection: z.enum(collectionKeys()),
  network: z.enum(networkKeys()),
  displayPriceEth: eth,
  previousPriceEth: eth.optional(),
  available: z.boolean(),
  rare: z.boolean(),
  version: positiveInt,
});

function categoriesKeys() {
  return Object.keys(categories) as (keyof typeof categories)[];
}
function collectionKeys() {
  return Object.keys(collections) as (keyof typeof collections)[];
}
function networkKeys() {
  return Object.keys(networks) as (keyof typeof networks)[];
}

export const nftDetail = nftSummary
  .extend({
    description: z.string(),
    rating: z
      .object({ score: z.number().min(0).max(5), count: positiveInt })
      .optional(),
    gallery: z.array(image),
    defaultEditionId: z.string(),
    editions: z.array(edition).min(1),
    attributes: z.array(z.string()),
    creator: z.string().nullable(),
    listedAt: z.iso.datetime(),
    trendingRank: positiveInt.nullable(),
  })
  .refine((nft) =>
    nft.editions.some((item) => item.id === nft.defaultEditionId),
  );

const fields = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(categoriesKeys()).optional(),
  collection: z.enum(collectionKeys()).optional(),
  network: z.enum(networkKeys()).optional(),
  minPriceEth: eth.optional(),
  maxPriceEth: eth.optional(),
  segment: z.enum(['all', 'new', 'trending']).default('all'),
  sort: z.enum(['newest', 'price-asc', 'price-desc']).default('newest'),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(9),
});
export const catalogSearch = fields.refine(
  ({ minPriceEth, maxPriceEth }) =>
    !minPriceEth || !maxPriceEth || new Decimal(minPriceEth).lte(maxPriceEth),
  {
    path: ['maxPriceEth'],
    message: 'O máximo deve ser maior ou igual ao mínimo.',
  },
);

export const catalogResponse = z.object({
  items: z.array(nftSummary),
  page: positiveInt,
  pageSize: positiveInt,
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  facets: z.object({
    categories: z.record(z.string(), z.number().int().nonnegative()),
    networks: z.record(z.string(), z.number().int().nonnegative()),
  }),
});
export const nftUpdated = z.object({
  eventId: z.string().min(1),
  nftId: id,
  version: positiveInt,
});
export type CatalogSearch = z.infer<typeof catalogSearch>;
export type Nft = z.infer<typeof nftDetail>;
export type NftSummary = z.infer<typeof nftSummary>;
export type NftUpdated = z.infer<typeof nftUpdated>;

export function normalizeCatalogSearch(
  raw: Record<string, unknown>,
): CatalogSearch {
  const result = catalogSearch.safeParse(raw);
  if (result.success) return result.data;
  const clean = { ...raw };
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string') delete clean[key];
  }
  const recovered = catalogSearch.safeParse(clean);
  return recovered.success ? recovered.data : catalogSearch.parse({});
}
