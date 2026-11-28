import { NativePrice } from './native-price';
import { FavoriteButton } from '@/features/account/favorite-button';
import { Link } from '@tanstack/react-router';
import { HomeHero } from './home-hero';
import { useQuery } from '@tanstack/react-query';
import { useRef, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import type { CatalogSearch, NftSummary } from '@/contracts/catalog';
import { CatalogFilters, CatalogSort } from './catalog-filters';
import { catalogKeys, getCatalog } from './catalog-api';
import { useCatalogRealtime } from './catalog-realtime';
import {
  assets,
  CatalogHeader,
  HomeEditorial,
  HomeFooter,
  Icon,
  MobileDock,
} from './home-composition';

const segments = [
  ['all', 'Todos os NFTs'],
  ['new', 'Novos lançamentos'],
  ['trending', 'Em alta'],
] as const;

function CatalogSearchForm({
  query,
  submit,
}: {
  query?: string;
  submit: (next: string) => void;
}) {
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(String(new FormData(event.currentTarget).get('q') ?? '').trim());
  }

  return (
    <form className="catalog-search" role="search" onSubmit={search}>
      <button
        type="submit"
        className="kurio-icon-action"
        aria-label="Pesquisar"
      >
        <Icon name="search" />
      </button>
      <input
        key={query ?? ''}
        defaultValue={query}
        name="q"
        type="search"
        aria-label="Buscar NFTs"
        placeholder="Explorar coleções"
        maxLength={100}
      />
    </form>
  );
}

export function NftCard({ item, index }: { item: NftSummary; index: number }) {
  return (
    <li className="nft-card">
      <Link to="/nfts/$id" params={{ id: item.id }} className="kurio-card-link">
        <div className="nft-image">
          <div
            className="nft-art"
            style={{ aspectRatio: item.image.width / item.image.height }}
          >
            <img
              src={item.image.url}
              alt=""
              width={item.image.width}
              height={item.image.height}
              loading={index < 2 ? 'eager' : 'lazy'}
            />
            {item.rare && <span className="nft-badge">Raro</span>}
          </div>
        </div>
        <h3>{item.name}</h3>
        <p>
          <strong>{item.displayPriceEth} ETH</strong>
          <NativePrice amount={item.displayPriceEth} network={item.network} />
          {item.previousPriceEth && <del>{item.previousPriceEth} ETH</del>}
        </p>
        {!item.available && (
          <span className="nft-availability">Indisponível</span>
        )}
      </Link>
      <FavoriteButton id={item.id} name={item.name} />
    </li>
  );
}

export function CatalogHome({
  search,
  onSearch,
  authOpen,
}: {
  search: CatalogSearch;
  onSearch: (value: CatalogSearch) => void;
  authOpen?: boolean;
}) {
  const drawer = useRef<HTMLDialogElement>(null);
  const notice = useCatalogRealtime();
  const results = useQuery({
    queryKey: catalogKeys.list(search),
    queryFn: ({ signal }) => getCatalog(search, signal),
  });
  const change = (patch: Partial<CatalogSearch>) =>
    onSearch({ ...search, ...patch, page: 1 });
  const submit = (q: string) => change({ q: q || undefined });
  const filters = { search, change, facets: results.data?.facets };
  const pageCount = results.data?.totalPages ?? 0;

  return (
    <div id="topo" className="kurio-home">
      <a className="skip-link" href="#catalogo">
        Ir ao catálogo
      </a>
      <CatalogHeader>
        <CatalogSearchForm query={search.q} submit={submit} />
      </CatalogHeader>
      <main>
        <div className="container-kurio">
          <div className="mobile-header">
            <CatalogSearchForm query={search.q} submit={submit} />
            <Button
              className="kurio-icon-action"
              aria-label="Abrir filtros"
              onClick={() => drawer.current?.showModal()}
            >
              <Icon name="mobile/filter" width={17} />
            </Button>
          </div>
          <HomeHero paused={authOpen} />
          <section
            className="catalog-layout"
            id="catalogo"
            aria-labelledby="catalog-title"
          >
            <h2 id="catalog-title" className="sr-only">
              Catálogo de NFTs
            </h2>
            <aside className="catalog-sidebar" aria-label="Filtros do catálogo">
              <CatalogFilters {...filters} />
              <div className="side-promotion">
                <strong>NFT em destaque</strong>
                <p>Oferta limitada</p>
                <img
                  src={`${assets}/banners/desktop/sage-nomad-banner-oferta-limitada.png`}
                  alt="Sage Nomad"
                  width="620"
                  height="732"
                  loading="lazy"
                />
              </div>
            </aside>
            <div className="catalog-content">
              <div className="catalog-toolbar">
                <div
                  className="catalog-segments"
                  role="group"
                  aria-label="Segmentos do catálogo"
                >
                  {segments.map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={search.segment === key}
                      onClick={() => change({ segment: key })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="desktop-sort">
                  <CatalogSort
                    value={search.sort}
                    change={(sort) => change({ sort })}
                  />
                </div>
              </div>
              <p className="sr-only" role="status">
                {notice ||
                  (results.isPending
                    ? 'Carregando catálogo'
                    : results.isFetching
                      ? 'Atualizando catálogo'
                      : results.data
                        ? `${results.data.totalItems} NFTs encontrados`
                        : '')}
              </p>
              {results.isPending && (
                <ul
                  className="nft-grid catalog-skeletons"
                  aria-label="Carregando catálogo"
                >
                  {Array.from({ length: 9 }, (_, i) => (
                    <li key={i} className="nft-card">
                      <div className="nft-image skeleton" />
                      <div className="skeleton skeleton-line" />
                    </li>
                  ))}
                </ul>
              )}
              {results.isError && (
                <div className="catalog-message" role="alert">
                  <p>
                    {results.isRefetchError
                      ? 'Não foi possível atualizar o catálogo. Os dados anteriores continuam disponíveis.'
                      : 'Não foi possível carregar o catálogo.'}
                  </p>
                  <Button onClick={() => void results.refetch()}>
                    {results.isRefetchError
                      ? 'Tentar atualizar novamente'
                      : 'Tentar novamente'}
                  </Button>
                </div>
              )}
              {results.data &&
                (results.data.items.length ? (
                  <ul className="nft-grid" aria-label="NFTs encontrados">
                    {results.data.items.map((item, index) => (
                      <NftCard key={item.id} item={item} index={index} />
                    ))}
                  </ul>
                ) : (
                  <div className="catalog-message">
                    <p>Nenhum NFT encontrado.</p>
                    <Button
                      onClick={() =>
                        onSearch({
                          segment: 'all',
                          sort: 'newest',
                          page: 1,
                          pageSize: search.pageSize,
                        })
                      }
                    >
                      Limpar filtros
                    </Button>
                  </div>
                ))}
              {pageCount > 1 && (
                <nav className="catalog-pagination" aria-label="Paginação">
                  <button
                    type="button"
                    className="kurio-control"
                    aria-label="Página anterior"
                    disabled={search.page <= 1}
                    onClick={() =>
                      onSearch({ ...search, page: search.page - 1 })
                    }
                  >
                    <Icon name="arrow-left" width={8} height={14} />
                  </button>
                  {Array.from(
                    { length: pageCount },
                    (_, index) => index + 1,
                  ).map((page) => (
                    <button
                      type="button"
                      key={page}
                      className="kurio-control"
                      aria-label={`Página ${page}`}
                      aria-current={page === search.page ? 'page' : undefined}
                      onClick={() => onSearch({ ...search, page })}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="kurio-control"
                    aria-label="Próxima página"
                    disabled={search.page >= pageCount}
                    onClick={() =>
                      onSearch({ ...search, page: search.page + 1 })
                    }
                  >
                    <Icon name="arrow-right" width={7} height={12} />
                  </button>
                </nav>
              )}
            </div>
          </section>
        </div>
        <HomeEditorial />
      </main>
      <HomeFooter />
      <MobileDock />
      <dialog
        className="filter-drawer"
        ref={drawer}
        aria-labelledby="filter-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) drawer.current?.close();
        }}
      >
        <div className="drawer-content">
          <header>
            <h2 id="filter-title">Filtros</h2>
            <Button
              className="kurio-icon-action"
              aria-label="Fechar filtros"
              variant="outline"
              onClick={() => drawer.current?.close()}
            >
              <Icon name="close" width={12} />
            </Button>
          </header>
          <CatalogFilters {...filters} mobile />
          <Button onClick={() => drawer.current?.close()}>
            Ver resultados
          </Button>
        </div>
      </dialog>
    </div>
  );
}
