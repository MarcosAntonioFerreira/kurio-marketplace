import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { isAxiosError } from 'axios';
import { Button } from '@/components/ui/button';
import { catalogKeys, getNftDetail } from './catalog-api';
import { useCatalogRealtime } from './catalog-realtime';

export function CatalogDetailBridge({ id }: { id: string }) {
  const notice = useCatalogRealtime();
  const detail = useQuery({
    queryKey: catalogKeys.detail(id),
    queryFn: ({ signal }) => getNftDetail(id, signal),
  });
  const missing =
    isAxiosError(detail.error) && detail.error.response?.status === 404;
  return (
    <main className="container-kurio space-y-4 py-10">
      <Link
        to="/"
        search={{ segment: 'all', sort: 'newest', page: 1, pageSize: 9 }}
        className="underline"
      >
        Voltar ao catálogo
      </Link>
      <p role="status">
        {notice || (detail.isPending ? 'Carregando NFT…' : '')}
      </p>
      {detail.data && (
        <>
          <h1>{detail.data.name}</h1>
          <p>{detail.data.displayPriceEth} ETH</p>
          {!detail.data.available && <p>Indisponível</p>}
        </>
      )}
      {missing && <h1>NFT não encontrado</h1>}
      {detail.isError && !missing && (
        <div role="alert">
          <p>Não foi possível carregar o NFT.</p>
          <Button onClick={() => void detail.refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}
    </main>
  );
}
