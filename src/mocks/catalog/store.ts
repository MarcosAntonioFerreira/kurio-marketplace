import Decimal from 'decimal.js';
import {
  nftDetail,
  nftSummary,
  type CatalogSearch,
  type Nft,
} from '@/contracts/catalog';
import { catalogSeed } from './fixtures';

const key = 'kurio.catalog.v1';
type Scenario =
  | 'default'
  | 'partial'
  | 'slow'
  | 'out-of-order'
  | 'offline-once'
  | 'error-once';
const scenarios: Scenario[] = [
  'default',
  'partial',
  'slow',
  'out-of-order',
  'offline-once',
  'error-once',
];
const selected =
  sessionStorage.getItem('kurio.catalog.scenario') ??
  import.meta.env.VITE_CATALOG_SCENARIO;
export const scenario =
  scenarios.find((value) => value === selected) ?? 'default';
let failed = false;

function load(): Nft[] {
  try {
    const stored = sessionStorage.getItem(key);
    if (stored) {
      const state = JSON.parse(stored);
      if (state.scenario === scenario) {
        const saved = nftDetail.array().parse(state.items);
        const byId = new Map(saved.map((item) => [item.id, item]));
        return catalogSeed(scenario === 'partial').map((item) => {
          const snapshot = byId.get(item.id);
          return snapshot ? { ...snapshot, image: item.image } : item;
        });
      }
    }
  } catch {
    /* A fresh seed also works when storage is unavailable. */
  }
  return catalogSeed(scenario === 'partial');
}

let items: Nft[] | undefined;

function getItems() {
  return (items ??= load());
}

export function resetCatalog() {
  items = catalogSeed(scenario === 'partial');
  failed = false;
  sessionStorage.removeItem(key);
}

export function getNft(id: string) {
  return getItems().find((item) => item.id === id);
}

export function updateNft(id: string, price: string, quantity: number) {
  const current = getNft(id);
  if (!current) return;
  const editions = current.editions.map((item) =>
    item.id === current.defaultEditionId
      ? { ...item, unitPriceEth: price, availableQuantity: quantity }
      : item,
  );
  const next = nftDetail.parse({
    ...current,
    displayPriceEth: price,
    editions,
    available: editions.some((item) => item.availableQuantity > 0),
    version: current.version + 1,
  });
  items = getItems().map((item) => (item.id === id ? next : item));
  sessionStorage.setItem(key, JSON.stringify({ scenario, items }));
  return {
    nftId: next.id,
    version: next.version,
    eventId: `nft:${next.id}:${next.version}`,
  };
}

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export function listNfts(params: CatalogSearch) {
  const allItems = getItems();
  const matches = allItems.filter((item) => {
    const price = new Decimal(item.displayPriceEth);
    return (
      (!params.q ||
        normalize(
          `${item.name} ${item.id} ${item.collection.replaceAll('-', ' ')}`,
        ).includes(normalize(params.q))) &&
      (!params.category || item.category === params.category) &&
      (!params.collection || item.collection === params.collection) &&
      (!params.network || item.network === params.network) &&
      (!params.minPriceEth || price.gte(params.minPriceEth)) &&
      (!params.maxPriceEth || price.lte(params.maxPriceEth)) &&
      (params.segment !== 'new' ||
        Date.parse(item.listedAt) >= Date.UTC(2026, 6, 23)) &&
      (params.segment !== 'trending' || item.trendingRank !== null)
    );
  });

  matches.sort((a, b) => {
    const price = new Decimal(a.displayPriceEth).cmp(b.displayPriceEth);
    const rank =
      params.segment === 'trending'
        ? (a.trendingRank ?? 0) - (b.trendingRank ?? 0)
        : 0;
    const order =
      params.sort === 'price-asc'
        ? price
        : params.sort === 'price-desc'
          ? -price
          : rank || b.listedAt.localeCompare(a.listedAt);
    return order || a.id.localeCompare(b.id);
  });
  const start = (params.page - 1) * params.pageSize;
  const counts = (field: 'category' | 'network') =>
    allItems.reduce<Record<string, number>>((totals, item) => {
      totals[item[field]] = (totals[item[field]] ?? 0) + 1;
      return totals;
    }, {});
  return {
    items: matches
      .slice(start, start + params.pageSize)
      .map((item) => nftSummary.parse(item)),
    page: params.page,
    pageSize: params.pageSize,
    totalItems: matches.length,
    totalPages: Math.ceil(matches.length / params.pageSize),
    facets: { categories: counts('category'), networks: counts('network') },
  };
}

export function catalogNetwork(q?: string) {
  const delay =
    scenario === 'slow'
      ? 900
      : scenario === 'out-of-order'
        ? q === 'Emerald'
          ? 850
          : 80
        : 120;
  const failure =
    !failed && (scenario === 'offline-once' || scenario === 'error-once')
      ? scenario
      : undefined;
  if (failure) failed = true;
  return { delay, failure };
}
