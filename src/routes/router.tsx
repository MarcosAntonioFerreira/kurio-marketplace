import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
} from '@tanstack/react-router';
import { FoundationPage } from '@/features/foundation/foundation-page';

const root = createRootRoute({
  notFoundComponent: () => (
    <main>
      <h1>Rota inexistente</h1>
      <Link to="/">Voltar ao início</Link>
    </main>
  ),
});
const index = createRoute({
  getParentRoute: () => root,
  path: '/',
  component: () => (
    <main className="p-6">
      <Link to="/fundacao" className="underline">
        Abrir validação da fundação
      </Link>
    </main>
  ),
});
const foundation = createRoute({
  getParentRoute: () => root,
  path: '/fundacao',
  component: FoundationPage,
});

export const router = createRouter({
  routeTree: root.addChildren([index, foundation]),
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
