import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCatalogRealtime } from '@/features/catalog/catalog-realtime';
import { Button } from '@/components/ui/button';
import type { Session } from '@/contracts/account';
import { getNftDetail, catalogKeys } from '@/features/catalog/catalog-api';
import { NftCard } from '@/features/catalog/catalog-home';
import { getFavorites, unauthorized } from './account-api';
import { favoriteKey } from './favorite-button';
import { replaceSession } from './session';

export function FavoritesPage({ owner }: { owner: Session }) {
  const client = useQueryClient();
  const notice = useCatalogRealtime();
  const favorites = useQuery({
    queryKey: favoriteKey(owner),
    staleTime: Infinity,
    queryFn: async ({ signal }) => {
      try {
        return await getFavorites(owner, signal);
      } catch (error) {
        if (unauthorized(error)) replaceSession(client, null, owner);
        throw error;
      }
    },
  });
  const ids = favorites.data ?? [];
  const items = useQueries({
    queries: ids.map((id) => ({
      queryKey: catalogKeys.detail(id),
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        try {
          return await getNftDetail(id, signal);
        } catch (error) {
          if (
            (error as { response?: { status?: number } }).response?.status ===
            404
          )
            return null;
          throw error;
        }
      },
    })),
  });
  const visible = items.flatMap((item) => (item.data ? [item.data] : []));
  const loading = items.some((item) => item.isPending);
  const failed = items.filter((item) => item.isError);
  return (
    <>
      <h1>NFTs favoritos</h1>
      {notice && (
        <p className="sr-only" role="status">
          {notice}
        </p>
      )}
      {(favorites.isPending || loading) && (
        <p role="status">Carregando favoritos…</p>
      )}
      {(favorites.isError || failed.length > 0) && (
        <div role="alert">
          <p>Não foi possível carregar os favoritos.</p>
          <Button
            onClick={() => {
              if (favorites.isError) void favorites.refetch();
              else failed.forEach((item) => void item.refetch());
            }}
          >
            Tentar novamente
          </Button>
        </div>
      )}
      {favorites.isSuccess && !loading && !failed.length && !visible.length && (
        <p>
          Você ainda não tem NFTs favoritos. Favorite um NFT no catálogo para
          encontrá-lo aqui.
        </p>
      )}
      {visible.length > 0 && (
        <ul className="nft-grid favorites-grid" aria-label="NFTs favoritos">
          {visible.map(
            (item, index) =>
              item && <NftCard key={item.id} item={item} index={index} />,
          )}
        </ul>
      )}
    </>
  );
}
