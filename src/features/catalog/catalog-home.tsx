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

function NftCard({ item, index }: { item: NftSummary; index: number }) {
  return (
    <li className="nft-card">
      <Link
        to="/nfts/$id"
        params={{ id: item.id }}
        className="kurio-card-link"
        aria-label={item.name}
      >
        <div className="nft-image">
          <img
            src={item.image.url}
            alt={item.image.alt}
            width={item.image.width}
            height={item.image.height}
            loading={index < 2 ? 'eager' : 'lazy'}
          />
          {item.rare && <span className="nft-badge">Raro</span>}
          {index === 0 && (
            <span className="card-heart" aria-hidden="true">
              <Icon name="heart-favorite" width={16} height={15} />
            </span>
          )}
        </div>
        <h3>{item.name}</h3>
        <p>
          <strong>{item.displayPriceEth} ETH</strong>
          {item.previousPriceEth && <del>{item.previousPriceEth} ETH</del>}
        </p>
        {!item.available && (
          <span className="nft-availability">Indisponível</span>
        )}
      </Link>
    </li>
  );
}

export function CatalogHome({
  search,
  onSearch,
}: {
  search: CatalogSearch;
  onSearch: (value: CatalogSearch) => void;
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
      <header className="desktop-header">
        <div className="container-kurio header-inner">
          <a aria-label="Kurio, início" href="#topo">
            <img
              src={`${assets}/brand/kurio-logo.svg`}
              alt="Kurio"
              width="47"
              height="11"
            />
          </a>
          <nav aria-label="Navegação principal">
            <a href="#topo" aria-current="page">
              Início
            </a>
            <a href="#catalogo">Mercado</a>
            <span>Criadores</span>
            <span>Aprenda</span>
          </nav>
          <div className="header-actions">
            <CatalogSearchForm query={search.q} submit={submit} />
            <span aria-hidden="true">
              <Icon name="desktop/cart" width={24} />
            </span>
            <span className="entry-label">
              <Icon name="login-logout" width={15} />
              Entrar
            </span>
          </div>
        </div>
      </header>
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
          <HomeHero />
          <section
            className="catalog-layout"
            id="catalogo"
            aria-label="Catálogo de NFTs"
          >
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
