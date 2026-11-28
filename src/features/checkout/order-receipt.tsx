import Decimal from 'decimal.js';
import { Link } from '@tanstack/react-router';
import { networks } from '@/contracts/catalog';
import type { PurchaseOrder } from '@/contracts/checkout';
import { Icon } from '@/features/catalog/home-composition';
import { NativePrice } from '@/features/catalog/native-price';
import { Button } from '@/components/ui/button';

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});

export function OrderReceipt({ order }: { order: PurchaseOrder }) {
  const { quote, transaction, provider, confirmedAt } = order;
  const network = quote.lines[0]?.network;
  return (
    <main className="receipt-page">
      <article className="receipt" aria-labelledby="receipt-title">
        <header className="receipt-header">
          <Link
            className="receipt-close kurio-icon-action"
            to="/carrinho"
            aria-label="Voltar ao carrinho"
          >
            <Icon name="close" width={13} />
          </Link>
          <Icon name="thank-you" width={80} height={80} />
          <h1 id="receipt-title" className="sr-only">
            Compra confirmada!
          </h1>
          <p role="status">Seus NFTs agora estão na sua carteira</p>
        </header>
        <dl className="receipt-meta">
          <div id="transacao" tabIndex={-1}>
            <dt>ID da transação</dt>
            <dd
              className="receipt-transaction"
              title={transaction ?? undefined}
            >
              {transaction}
            </dd>
          </div>
          <div>
            <dt>Data</dt>
            <dd>
              {confirmedAt && (
                <time dateTime={confirmedAt}>
                  {dateFormat
                    .format(new Date(confirmedAt))
                    .replaceAll(' de ', ' ')}
                </time>
              )}
            </dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>
              {quote.payment
                ? quote.payment.total + ' ' + quote.payment.currency
                : quote.total + ' ETH'}
            </dd>
          </div>
          <div>
            <dt>Carteira</dt>
            <dd>{provider}</dd>
          </div>
        </dl>
        <div className="receipt-body">
          <h2>Detalhes da transação</h2>
          <table>
            <thead>
              <tr>
                <th scope="col">NFTs</th>
                <th scope="col">Edições</th>
                <th scope="col">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {quote.lines.map((line) => {
                const subtotal = new Decimal(line.price)
                  .times(line.quantity)
                  .toFixed();
                return (
                  <tr key={line.nftId + ':' + line.editionId}>
                    <th scope="row">
                      <div className="receipt-item">
                        <img
                          src={line.image.url}
                          alt=""
                          width={70}
                          height={70}
                        />
                        <span>
                          <strong>{line.name}</strong>
                          <small>ID do token: #{line.nftId}</small>
                        </span>
                      </div>
                    </th>
                    <td>
                      {line.edition}
                      <br />× {line.quantity}
                    </td>
                    <td className="receipt-price">
                      {subtotal} ETH
                      <NativePrice amount={subtotal} network={line.network} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <dl className="receipt-totals">
            <div>
              <dt>Subtotal</dt>
              <dd>{quote.subtotal} ETH</dd>
            </div>
            {quote.coupon && (
              <div>
                <dt>Desconto ({quote.coupon})</dt>
                <dd>{quote.discount} ETH</dd>
              </div>
            )}
            <div>
              <dt>Taxa de rede</dt>
              <dd>{quote.fee} ETH</dd>
            </div>
            <div className="receipt-total">
              <dt>Total</dt>
              <dd>{quote.total} ETH</dd>
            </div>
            {quote.payment && quote.payment.currency !== 'ETH' && (
              <div>
                <dt>Pagamento simulado</dt>
                <dd>
                  {quote.payment.total} {quote.payment.currency}
                </dd>
              </div>
            )}
          </dl>
          <footer className="receipt-footer">
            <p>
              Compra confirmada na simulação
              {network ? ` para a rede ${networks[network]}` : ''}. Esta
              transação é demonstrativa.
            </p>
            <Button asChild>
              <a href="#transacao">Ver transação simulada</a>
            </Button>
          </footer>
        </div>
      </article>
    </main>
  );
}
