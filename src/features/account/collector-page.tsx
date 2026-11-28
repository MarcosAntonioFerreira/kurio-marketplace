import { Link, useRouter, useRouterState } from '@tanstack/react-router';
import { useEffect, type ReactNode } from 'react';
import type { Session } from '@/contracts/account';
import { normalizeCatalogSearch } from '@/contracts/catalog';
import {
  CatalogHeader,
  Icon,
  MobileDock,
} from '@/features/catalog/home-composition';
import { AccountControl } from './account-control';
import { useSession } from './session';

export function CollectorPage({
  section,
  children,
}: {
  section: 'profile' | 'wallets' | 'favorites' | 'collection' | 'orders';
  children: (owner: Session) => ReactNode;
}) {
  const { data: owner, isError, refetch } = useSession();
  const router = useRouter();
  const path = {
    profile: '/perfil',
    wallets: '/carteiras',
    favorites: '/favoritos',
    collection: '/meus-nfts',
    orders: '/transacoes',
  }[section];
  const location = useRouterState({ select: (state) => state.location });
  useEffect(() => {
    if (owner === null && location.pathname.replace(/\/$/, '') === path)
      void router.navigate({
        to: '/login',
        search: { next: location.href },
        replace: true,
      });
  }, [location, owner, path, router]);
  if (isError)
    return (
      <main className="container-kurio py-8">
        <p role="alert">Não foi possível consultar a sessão.</p>
        <button onClick={() => void refetch()}>Tentar novamente</button>
      </main>
    );
  if (!owner)
    return (
      <main className="container-kurio py-8">
        <p role="status">Verificando sua sessão…</p>
      </main>
    );
  return (
    <>
      <CatalogHeader detail>
        <Link
          to="/"
          search={normalizeCatalogSearch({})}
          hash="catalogo"
          aria-label="Buscar NFTs"
        >
          <Icon name="search" />
        </Link>
      </CatalogHeader>
      <main className="container-kurio collector-page">
        <nav className="collector-nav" aria-label="Gerenciamento da conta">
          <h2>Meu perfil</h2>
          <p className="collector-mobile-name">{owner.user.name}</p>
          <label className="collector-mobile-nav">
            <Icon
              name={
                section === 'profile'
                  ? 'user'
                  : section === 'wallets'
                    ? 'desktop/pin-location'
                    : 'heart-favorite'
              }
            />
            <select
              aria-label="Gerenciamento da conta"
              value={path}
              onChange={(event) => {
                const to = event.target.value;
                if (
                  to === '/perfil' ||
                  to === '/carteiras' ||
                  to === '/favoritos' ||
                  to === '/meus-nfts' ||
                  to === '/transacoes'
                )
                  void router.navigate({ to });
              }}
            >
              <option value="/perfil">Dados do perfil</option>
              <option value="/carteiras">Carteiras</option>
              <option value="/meus-nfts">Meus NFTs</option>
              <option value="/transacoes">Transações</option>
              <option disabled>Atividade (indisponível)</option>
              <option value="/favoritos">Lista de interesse</option>
              <option disabled>Ofertas (indisponível)</option>
              <option disabled>Arquivos baixados (indisponível)</option>
              <option disabled>Suporte (indisponível)</option>
            </select>
          </label>
          <div className="collector-desktop-nav">
            {[
              { label: 'Dados do perfil', icon: 'user', to: '/perfil' },
              {
                label: 'Carteiras',
                icon: 'desktop/pin-location',
                to: '/carteiras',
              },
              { label: 'Meus NFTs', icon: 'desktop/image', to: '/meus-nfts' },
              {
                label: 'Transações',
                icon: 'desktop/activity',
                to: '/transacoes',
              },
              { label: 'Atividade', icon: 'desktop/cart' },
              {
                label: 'Lista de interesse',
                icon: 'heart-favorite',
                to: '/favoritos',
              },
              { label: 'Ofertas', icon: 'desktop/activity' },
              { label: 'Arquivos baixados', icon: 'desktop/download' },
              { label: 'Suporte', icon: 'desktop/danger' },
            ].map(({ label, icon, to }) =>
              to ? (
                <Link
                  key={label}
                  to={
                    to as
                      | '/perfil'
                      | '/carteiras'
                      | '/favoritos'
                      | '/meus-nfts'
                      | '/transacoes'
                  }
                  aria-current={path === to ? 'page' : undefined}
                >
                  <Icon name={icon} width={17} />
                  {label}
                </Link>
              ) : (
                <button
                  key={label}
                  type="button"
                  disabled
                  aria-label={label + ' (indisponível)'}
                  title="Indisponível"
                >
                  <Icon name={icon} width={17} />
                  {label}
                </button>
              ),
            )}
            <AccountControl sidebar />
          </div>
        </nav>
        <section className="collector-content" key={owner.id}>
          {children(owner)}
        </section>
      </main>
      <MobileDock />
    </>
  );
}
