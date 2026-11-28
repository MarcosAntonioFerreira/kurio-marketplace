import {
  catalogResponse,
  nftDetail,
  type CatalogSearch,
} from '@/contracts/catalog';
import { httpClient } from '@/lib/http';

export const catalogKeys = {
  all: ['catalog'] as const,
  list: (params: CatalogSearch) => ['catalog', 'list', params] as const,
  detail: (id: string) => ['catalog', 'detail', id] as const,
};

export async function getCatalog(params: CatalogSearch, signal: AbortSignal) {
  const { data } = await httpClient.get<unknown>('/nfts', { params, signal });
  return catalogResponse.parse(data);
}

export async function getNftDetail(id: string, signal: AbortSignal) {
  const { data } = await httpClient.get<unknown>(
    `/nfts/${encodeURIComponent(id)}`,
    { signal },
  );
  return nftDetail.parse(data);
}
