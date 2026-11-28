import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  useRouter,
  useRouterState,
} from '@tanstack/react-router';
import { normalizeCatalogSearch } from '@/contracts/catalog';
import { CatalogDetailBridge } from '@/features/catalog/catalog-detail-bridge';
import { AuthPage, authSearch } from '@/features/account/auth-page';
import { CatalogHome } from '@/features/catalog/catalog-home';
import { FoundationPage } from '@/features/foundation/foundation-page';

const root = createRootRoute({
  component: AppLayout,
  notFoundComponent: () => (
    <main className="container-kurio py-12">
      <h1>Rota inexistente</h1>
      <Link to="/" search={normalizeCatalogSearch({})}>
        Voltar ao início
      </Link>
    </main>
  ),
});

function AppLayout() {
  const location = useRouterState({ select: ({ location }) => location });
  const currentPath = location.pathname.replace(/\/$/, '') || '/';
  const authOpen = currentPath === '/login' || currentPath === '/cadastro';
  const origin = authOpen ? authSearch(location.search).next : location.href;
  const context = new URL(origin ?? '/', window.location.origin);
  const router = useRouter();
  const search = normalizeCatalogSearch(
    router.options.parseSearch(context.search),
  );
  const detailMatch = /^\/nfts\/([^/]+)\/?$/.exec(context.pathname);
  const showHome = context.pathname === '/';

  return (
    <>
      {(showHome || detailMatch) && (
        <div
          className={authOpen ? 'auth-background' : undefined}
          inert={authOpen}
          aria-hidden={authOpen || undefined}
        >
          {showHome ? (
            <CatalogHome
              search={search}
              onSearch={(next) =>
                void router.navigate({ to: '/', search: next })
              }
              authOpen={authOpen}
            />
          ) : (
            detailMatch && (
              <CatalogDetailBridge
                key={detailMatch[1]}
                id={decodeURIComponent(detailMatch[1])}
              />
            )
          )}
        </div>
      )}
      <Outlet />
    </>
  );
}

const index = createRoute({
  getParentRoute: () => root,
  path: '/',
  validateSearch: normalizeCatalogSearch,
  component: () => null,
});
const foundation = createRoute({
  getParentRoute: () => root,
  path: '/fundacao',
  component: FoundationPage,
});
const nft = createRoute({
  getParentRoute: () => root,
  path: '/nfts/$id',
  component: () => null,
});
const login = createRoute({
  getParentRoute: () => root,
  path: '/login',
  validateSearch: authSearch,
  component: () => <AuthPage mode="login" search={login.useSearch()} />,
});
const registration = createRoute({
  getParentRoute: () => root,
  path: '/cadastro',
  validateSearch: authSearch,
  component: () => (
    <AuthPage mode="register" search={registration.useSearch()} />
  ),
});

export const router = createRouter({
  routeTree: root.addChildren([index, foundation, nft, login, registration]),
});
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
