import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
} from '@tanstack/react-router';
import { normalizeCatalogSearch } from '@/contracts/catalog';
import { CatalogDetailBridge } from '@/features/catalog/catalog-detail-bridge';
import { CatalogHome } from '@/features/catalog/catalog-home';
import { FoundationPage } from '@/features/foundation/foundation-page';

const root = createRootRoute({
  notFoundComponent: () => (
    <main className="container-kurio py-12">
      <h1>Rota inexistente</h1>
      <Link
        to="/"
        search={{ segment: 'all', sort: 'newest', page: 1, pageSize: 9 }}
      >
        Voltar ao início
      </Link>
    </main>
  ),
});
const index = createRoute({
  getParentRoute: () => root,
  path: '/',
  validateSearch: normalizeCatalogSearch,
  component: HomeRoute,
});
function HomeRoute() {
  const search = index.useSearch();
  const navigate = index.useNavigate();
  return (
    <CatalogHome
      search={search}
      onSearch={(next) => void navigate({ search: next })}
    />
  );
}
const foundation = createRoute({
  getParentRoute: () => root,
  path: '/fundacao',
  component: FoundationPage,
});

const nft = createRoute({
  getParentRoute: () => root,
  path: '/nfts/$id',
  component: NftRoute,
});
function NftRoute() {
  return <CatalogDetailBridge id={nft.useParams().id} />;
}

export const router = createRouter({
  routeTree: root.addChildren([index, foundation, nft]),
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
