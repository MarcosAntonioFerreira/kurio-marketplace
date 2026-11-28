import { NativePrice } from './native-price';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { isAxiosError } from 'axios';
import Decimal from 'decimal.js';
import { AddToCart } from '@/features/checkout/cart-actions';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  collections,
  networks,
  normalizeCatalogSearch,
  type Nft,
} from '@/contracts/catalog';
import { FavoriteButton } from '@/features/account/favorite-button';

import { catalogKeys, getCatalog, getNftDetail } from './catalog-api';
import { useCatalogRealtime } from './catalog-realtime';
import { CatalogHeader, HomeFooter, Icon } from './home-composition';

const homeSearch = normalizeCatalogSearch({});
export function CatalogDetailBridge({ id }: { id: string }) {
  const notice = useCatalogRealtime();
  const detail = useQuery({
    queryKey: catalogKeys.detail(id),
    queryFn: ({ signal }) => getNftDetail(id, signal),
  });
  const missing =
    isAxiosError(detail.error) && detail.error.response?.status === 404;
  return (
    <>
      <CatalogHeader detail>
        <Link
          to="/"
          search={homeSearch}
          hash="catalogo"
          aria-label="Buscar NFTs"
          className="kurio-icon-action"
        >
          <Icon name="search" />
        </Link>
      </CatalogHeader>
      <main className="container-kurio detail-page" tabIndex={-1}>
        <div className="detail-back">
          <Link to="/" search={homeSearch} aria-label="Voltar ao início">
            <Icon name="arrow-left" width={8} height={14} />
            <span>Início</span>
          </Link>
          <span aria-hidden="true"> / Mercado</span>
          {detail.data && (
            <div className="detail-mobile-favorite">
              <FavoriteButton id={detail.data.id} name={detail.data.name} />
            </div>
          )}
        </div>
        <p role="status" className="sr-only">
          {notice || (detail.isPending ? 'Carregando NFT…' : '')}
        </p>
        {detail.isPending && (
          <div className="detail-grid" aria-label="Carregando detalhe">
            <div className="detail-image skeleton" />
            <div className="detail-placeholder skeleton" />
          </div>
        )}
        {detail.isError &&
          !detail.data &&
          (missing ? (
            <h1>NFT não encontrado</h1>
          ) : (
            <div className="catalog-message" role="alert">
              <p>Não foi possível carregar o NFT.</p>
              <Button onClick={() => void detail.refetch()}>
                Tentar novamente
              </Button>
            </div>
          ))}
        {detail.data && (
          <>
            {detail.isRefetchError && (
              <div className="catalog-message" role="alert">
                <p>Não foi possível atualizar o NFT.</p>
                <Button onClick={() => void detail.refetch()}>
                  Tentar novamente
                </Button>
              </div>
            )}
            <DetailContent key={detail.data.id} nft={detail.data} />
            <RelatedNfts key={`related-${detail.data.id}`} nft={detail.data} />
          </>
        )}
      </main>
      <div className="detail-footer">
        <HomeFooter />
      </div>
    </>
  );
}

function DetailContent({ nft }: { nft: Nft }) {
  const [editionId, selectEdition] = useState(nft.defaultEditionId);
  const [requested, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [section, setSection] = useState<'about' | 'reviews'>('about');
  const edition = nft.editions.find((item) => item.id === editionId);
  const maximum = edition
    ? Math.min(edition.availableQuantity, edition.purchaseLimit)
    : 0;
  const quantity = Math.min(requested, maximum);
  const total =
    edition && quantity
      ? new Decimal(edition.unitPriceEth).times(quantity).toFixed()
      : '0';
  const gallery = [nft.image, ...nft.gallery];
  // The Emerald reference repeats the same image in four selectable slots.
  if (nft.id === '042' && gallery.length === 1)
    gallery.push(nft.image, nft.image, nft.image);
  const image = gallery[imageIndex] ?? nft.image;
  const rating = nft.rating;

  return (
    <>
      <div className="detail-grid">
        <div className="detail-gallery">
          <div className="detail-thumbnails" aria-label="Galeria do NFT">
            {gallery.map((item, index) => (
              <button
                type="button"
                key={index}
                className="kurio-control"
                aria-label={`Imagem ${index + 1} de ${gallery.length}`}
                aria-pressed={index === imageIndex}
                onClick={() => setImageIndex(index)}
              >
                <img
                  src={item.url}
                  alt=""
                  width={item.width}
                  height={item.height}
                />
              </button>
            ))}
          </div>
          <div className="detail-image">
            <img
              fetchPriority="high"
              src={image.url}
              alt={image.alt}
              width={image.width}
              height={image.height}
            />
          </div>
        </div>
        <section className="detail-information" aria-labelledby="nft-title">
          <div className="detail-title">
            <h1 id="nft-title">{nft.name}</h1>
            <strong className="detail-unit" aria-label="Preço da edição">
              {edition?.unitPriceEth ?? '—'} ETH
            </strong>
            {edition && (
              <NativePrice
                amount={edition.unitPriceEth}
                network={nft.network}
              />
            )}
            {rating ? (
              <span
                className="detail-rating"
                aria-label={`Avaliação ${rating.score} de 5, ${rating.count} avaliações`}
              >
                <span aria-hidden="true">
                  <Icon name="star" width={14} />
                  <span className="desktop-rating">
                    <Icon name="star" width={14} />
                    <Icon name="star" width={14} />
                    <Icon name="star" width={14} />
                    <Icon name="star" width={14} />
                  </span>
                </span>
                {rating.score} ({rating.count})
              </span>
            ) : (
              <span className="detail-rating detail-rating-empty">
                Sem avaliações
              </span>
            )}
          </div>
          <p className="detail-summary">
            <strong>Sobre este NFT:</strong>{' '}
            {nft.description.trim() || 'Descrição não disponível.'}
          </p>
          <fieldset className="detail-editions">
            <legend>Edição:</legend>
            {nft.editions.map((item) => (
              <button
                key={item.id}
                type="button"
                className="kurio-control"
                aria-pressed={item.id === editionId}
                disabled={!item.availableQuantity}
                title={
                  !item.availableQuantity ? 'Edição indisponível' : undefined
                }
                onClick={() => {
                  selectEdition(item.id);
                  setQuantity(1);
                }}
              >
                {item.label.toUpperCase()}
              </button>
            ))}
          </fieldset>
          <dl className="detail-facts">
            <div>
              <dt>ID do token:</dt>
              <dd>#{nft.id}</dd>
            </div>
            <div>
              <dt>Coleção:</dt>
              <dd>{collections[nft.collection]}</dd>
            </div>
            <div>
              <dt>Rede:</dt>
              <dd>{networks[nft.network]}</dd>
            </div>
            {
              <div>
                <dt>Atributos:</dt>
                <dd>
                  {nft.attributes.length
                    ? nft.attributes.join(', ')
                    : 'Não informados'}
                </dd>
              </div>
            }
          </dl>
          <div className="detail-actions">
            <div
              className="detail-quantity"
              role="group"
              aria-label="Quantidade"
            >
              <span>Qtd.</span>
              <button
                type="button"
                className="kurio-control"
                aria-label="Diminuir quantidade"
                disabled={quantity <= 1}
                onClick={() => setQuantity(quantity - 1)}
              >
                −
              </button>
              <output aria-label="Quantidade selecionada">{quantity}</output>
              <button
                type="button"
                className="kurio-control"
                aria-label="Aumentar quantidade"
                disabled={quantity >= maximum}
                onClick={() => setQuantity(quantity + 1)}
              >
                +
              </button>
            </div>
            <strong className="detail-total" aria-label="Subtotal">
              {total} ETH
            </strong>
            <div className="detail-ctas">
              <AddToCart
                item={
                  edition
                    ? { nftId: nft.id, editionId: edition.id, quantity }
                    : null
                }
              />
              <button
                className="detail-mobile-cart"
                type="button"
                disabled
                aria-label="Carrinho indisponível"
              >
                <Icon name="mobile/cart-full" width={18} height={17} />
              </button>
              <FavoriteButton id={nft.id} name={nft.name} showText />
            </div>
          </div>
          {!maximum && (
            <p className="detail-stock" role="status">
              Edição indisponível
            </p>
          )}
        </section>
      </div>
      <section className="detail-more">
        <div
          className="catalog-segments"
          role="group"
          aria-label="Informações do NFT"
        >
          <button
            type="button"
            aria-pressed={section === 'about'}
            onClick={() => setSection('about')}
          >
            Detalhes do NFT
          </button>
          <button
            type="button"
            aria-pressed={section === 'reviews'}
            onClick={() => setSection('reviews')}
          >
            Avaliações de colecionadores{rating ? ` (${rating.count})` : ''}
          </button>
        </div>
        {section === 'about' ? (
          <>
            <p>{nft.description.trim() || 'Descrição não disponível.'}</p>
            <p>
              <strong>Rede:</strong> {networks[nft.network]}
            </p>
          </>
        ) : (
          <p>
            {rating
              ? `Nota simulada: ${rating.score} de 5 em ${rating.count} avaliações.`
              : 'Nenhuma avaliação disponível.'}
          </p>
        )}
      </section>
    </>
  );
}

const relatedGroupSize = 5;

function RelatedNfts({ nft }: { nft: Nft }) {
  const [group, setGroup] = useState(0);
  const search = { ...homeSearch, collection: nft.collection, pageSize: 50 };
  const list = useQuery({
    queryKey: [...catalogKeys.list(search), 'related'],
    queryFn: async ({ signal }) => {
      const first = await getCatalog(search, signal);
      const rest = await Promise.all(
        Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, index) =>
          getCatalog({ ...search, page: index + 2 }, signal),
        ),
      );
      return [first, ...rest].flatMap((page) => page.items);
    },
  });
  const related = list.data?.filter((item) => item.id !== nft.id) ?? [];
  const groups = Math.ceil(related.length / relatedGroupSize);
  const active = Math.min(group, Math.max(0, groups - 1));
  const visible = related.slice(
    active * relatedGroupSize,
    (active + 1) * relatedGroupSize,
  );

  return (
    <section className="detail-related" aria-labelledby="detail-related-title">
      <h2 id="detail-related-title">Mais desta coleção</h2>
      {list.isPending && <p role="status">Carregando NFTs da coleção…</p>}
      {list.isError && (
        <div className="detail-related-error" role="alert">
          <p>
            {list.isRefetchError
              ? 'Não foi possível atualizar os NFTs da coleção.'
              : 'Não foi possível carregar os NFTs da coleção.'}
          </p>
          <Button onClick={() => void list.refetch()}>Tentar novamente</Button>
        </div>
      )}
      {list.isSuccess && !related.length && (
        <p>Nenhum outro NFT nesta coleção.</p>
      )}
      {visible.length > 0 && (
        <ul>
          {visible.map((item) => (
            <li key={item.id}>
              <Link
                className="kurio-card-link"
                to="/nfts/$id"
                params={{ id: item.id }}
              >
                <div className="detail-related-image">
                  <img
                    src={item.image.url}
                    alt={item.image.alt}
                    width={item.image.width}
                    height={item.image.height}
                    loading="lazy"
                  />
                </div>
                <span>{item.name}</span>
                <strong>{item.displayPriceEth} ETH</strong>
                <NativePrice
                  amount={item.displayPriceEth}
                  network={item.network}
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {groups > 1 && (
        <nav className="detail-related-pages" aria-label="Grupos da coleção">
          {Array.from({ length: groups }, (_, index) => (
            <button
              key={index}
              type="button"
              className="kurio-control"
              aria-label={`Grupo ${index + 1} da coleção`}
              aria-current={active === index ? 'true' : undefined}
              onClick={() => setGroup(index)}
            />
          ))}
        </nav>
      )}
    </section>
  );
}
