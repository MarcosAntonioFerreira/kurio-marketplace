import { lazy, Suspense } from 'react';
import { CollectorPage } from '@/features/account/collector-page';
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

const ProfilePage = lazy(() =>
  import('@/features/account/profile-page').then((module) => ({
    default: module.ProfilePage,
  })),
);

const WalletsPage = lazy(() =>
  import('@/features/account/wallets-page').then((module) => ({
    default: module.WalletsPage,
  })),
);

const FavoritesPage = lazy(() =>
  import('@/features/account/favorites-page').then((module) => ({
    default: module.FavoritesPage,
  })),
);

const CartPage = lazy(() =>
  import('@/features/checkout/pages').then((module) => ({
    default: module.CartPage,
  })),
);

const OrderPage = lazy(() =>
  import('@/features/checkout/pages').then((module) => ({
    default: module.OrderPage,
  })),
);

const PaymentPage = lazy(() =>
  import('@/features/checkout/pages').then((module) => ({
    default: module.PaymentPage,
  })),
);

const ProtectedPurchase = lazy(() =>
  import('@/features/checkout/pages').then((module) => ({
    default: module.ProtectedPurchase,
  })),
);

const FoundationPage = lazy(() =>
  import('@/features/foundation/foundation-page').then(
    ({ FoundationPage }) => ({
      default: FoundationPage,
    }),
  ),
);

const PurchasesPage = lazy(() =>
  import('@/features/account/purchases-page').then((module) => ({
    default: module.PurchasesPage,
  })),
);

const InfoPage = lazy(() =>
  import('@/features/catalog/info-page').then((module) => ({
    default: module.InfoPage,
  })),
);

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
      <Suspense fallback={<p role="status">Carregando...</p>}>
        <Outlet />
      </Suspense>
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

const profile = createRoute({
  getParentRoute: () => root,
  path: '/perfil',
  component: () => (
    <CollectorPage section="profile">
      {(owner) => <ProfilePage owner={owner} />}
    </CollectorPage>
  ),
});
const wallets = createRoute({
  getParentRoute: () => root,
  path: '/carteiras',
  component: () => (
    <CollectorPage section="wallets">
      {(owner) => <WalletsPage owner={owner} />}
    </CollectorPage>
  ),
});
const favorites = createRoute({
  getParentRoute: () => root,
  path: '/favoritos',
  component: () => (
    <CollectorPage section="favorites">
      {(owner) => <FavoritesPage owner={owner} />}
    </CollectorPage>
  ),
});

const cart = createRoute({
  getParentRoute: () => root,
  path: '/carrinho',
  component: CartPage,
});
const payment = createRoute({
  getParentRoute: () => root,
  path: '/pagamento',
  component: () => (
    <ProtectedPurchase path="/pagamento">
      {(owner) => <PaymentPage owner={owner} />}
    </ProtectedPurchase>
  ),
});
const order = createRoute({
  getParentRoute: () => root,
  path: '/pedidos/$id',
  component: OrderRoute,
});
function OrderRoute() {
  const { id } = order.useParams();
  return (
    <ProtectedPurchase path="/pedidos/">
      {(owner) => <OrderPage owner={owner} id={id} />}
    </ProtectedPurchase>
  );
}

const collection = createRoute({
  getParentRoute: () => root,
  path: '/meus-nfts',
  component: () => (
    <CollectorPage section="collection">
      {(owner) => <PurchasesPage owner={owner} mode="collection" />}
    </CollectorPage>
  ),
});
const transactions = createRoute({
  getParentRoute: () => root,
  path: '/transacoes',
  component: () => (
    <CollectorPage section="orders">
      {(owner) => <PurchasesPage owner={owner} mode="orders" />}
    </CollectorPage>
  ),
});
const creators = createRoute({
  getParentRoute: () => root,
  path: '/criadores',
  component: () => <InfoPage mode="creators" />,
});
const learn = createRoute({
  getParentRoute: () => root,
  path: '/aprenda',
  component: () => <InfoPage mode="learn" />,
});
export const router = createRouter({
  routeTree: root.addChildren([
    index,
    foundation,
    nft,
    login,
    registration,
    profile,
    wallets,
    favorites,
    collection,
    transactions,
    creators,
    learn,
    cart,
    payment,
    order,
  ]),
});
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
