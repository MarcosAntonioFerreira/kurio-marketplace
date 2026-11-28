import './styles.css';

async function bootstrap() {
  if (
    window.location.pathname === '/' &&
    window.matchMedia('(max-width: 899px)').matches
  ) {
    const preload = document.createElement('link');
    preload.rel = 'preload';
    preload.as = 'image';
    preload.href = '/assets/banners/mobile/background-banner-hero.webp';
    preload.fetchPriority = 'high';
    document.head.append(preload);
  }
  if (import.meta.env.VITE_ENABLE_MSW === 'true') {
    const { worker } = await import('./mocks/browser');
    await worker.start({ onUnhandledRequest: 'warn' });
  }
  const { mount } = await import('./app/mount');
  mount();
}

void bootstrap().catch((error: unknown) => {
  console.error(error);
  const root = document.getElementById('root');
  if (root) root.textContent = 'Falha ao iniciar a fundação técnica.';
});
