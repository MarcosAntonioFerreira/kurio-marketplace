import { NotificationProvider } from '@/components/ui/notification';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { createRoot } from 'react-dom/client';
import { SessionLifecycle } from '@/features/account/session';
import { router } from '@/routes/router';

export function mount() {
  const element = document.getElementById('root');
  if (!element) throw new Error('Elemento raiz indisponível.');

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  createRoot(element).render(
    <QueryClientProvider client={queryClient}>
      <SessionLifecycle />
      <NotificationProvider>
        <RouterProvider router={router} />
      </NotificationProvider>
    </QueryClientProvider>,
  );
}
