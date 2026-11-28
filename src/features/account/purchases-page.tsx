import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Session } from '@/contracts/account';
import {
  collections,
  networks,
  normalizeCatalogSearch,
} from '@/contracts/catalog';
import { collectionEntries, purchaseOrder } from '@/contracts/checkout';
import { checkoutConfig } from '@/features/checkout/api';
import { httpClient } from '@/lib/http';
import { unauthorized } from './account-api';
import { replaceSession } from './session';

export function PurchasesPage({
  owner,
  mode,
}: {
  owner: Session;
  mode: 'orders' | 'collection';
}) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['private', owner.user.id, owner.id, mode],
    queryFn: async ({ signal }) => {
      try {
        const { data } = await httpClient.get(
          '/' + mode,
          checkoutConfig(owner, signal),
        );
        return mode === 'orders'
          ? { orders: purchaseOrder.array().parse(data), entries: [] }
          : { entries: collectionEntries.parse(data), orders: [] };
      } catch (error) {
        if (unauthorized(error)) replaceSession(client, null, owner);
        throw error;
      }
    },
    refetchInterval: (query) =>
      query.state.data?.orders.some(({ status }) => status === 'pending')
        ? 3000
        : false,
  });
  const status = {
    pending: 'Pendente',
    confirmed: 'Confirmado',
    declined: 'Recusado',
  };
  return (
    <>
      <h1>{mode === 'orders' ? 'Transações' : 'Meus NFTs'}</h1>
      {query.isPending && <p role="status">Carregando…</p>}
      {query.isError && (
        <p role="alert">
          Falha ao consultar seus dados.{' '}
          <button onClick={() => void query.refetch()}>Tentar novamente</button>
        </p>
      )}
      {query.data &&
        !query.data.orders.length &&
        !query.data.entries.length && (
          <div className="purchase-card">
            <p>
              {mode === 'orders'
                ? 'Você ainda não tem transações.'
                : 'Sua coleção começa aqui'}
            </p>
            <Link
              className="purchase-cta"
              to="/"
              hash="catalogo"
              search={normalizeCatalogSearch({})}
            >
              Explorar marketplace
            </Link>
          </div>
        )}
      {query.data?.orders.length ? (
        <ul className="cart-lines">
          {query.data.orders.map((order) => {
            const date = order.createdAt ?? order.confirmedAt;
            const network = order.quote.lines[0]?.network;
            return (
              <li className="purchase-card" key={order.id}>
                <strong>{status[order.status]}</strong>
                <p className="owned-id">{order.id}</p>
                {date && (
                  <time dateTime={date}>
                    {new Intl.DateTimeFormat('pt-BR', {
                      dateStyle: 'medium',
                    }).format(new Date(date))}
                  </time>
                )}
                {order.quote.lines.map((line) => (
                  <p key={line.nftId + line.editionId}>
                    {line.name} · {line.edition} × {line.quantity}
                  </p>
                ))}
                <p>
                  {network && networks[network]} ·{' '}
                  {order.quote.payment
                    ? order.quote.payment.total +
                      ' ' +
                      order.quote.payment.currency
                    : order.quote.total + ' ETH'}
                </p>
                {order.status === 'confirmed' && (
                  <Link to="/pedidos/$id" params={{ id: order.id }}>
                    Ver recibo
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
      {query.data?.entries.length ? (
        <ul className="owned-grid">
          {query.data.entries.map((entry) => (
            <li className="purchase-card" key={entry.nftId + entry.editionId}>
              <img
                src={entry.image.url}
                alt=""
                width={entry.image.width}
                height={entry.image.height}
                loading="lazy"
              />
              <h2>{entry.name}</h2>
              <p>Em sua coleção · Token #{entry.nftId}</p>
              <p>
                {entry.collection && collections[entry.collection]} ·{' '}
                {networks[entry.network]}
              </p>
              <p>
                Edição {entry.edition} · {entry.quantity} em posse
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
