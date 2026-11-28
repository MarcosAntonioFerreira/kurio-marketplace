import { expect, test, type Page } from '@playwright/test';

const cards = (page: Page) =>
  page.getByRole('list', { name: 'NFTs encontrados' }).getByRole('listitem');
const action = (page: Page, body: object) =>
  page.evaluate(
    async (command) =>
      (
        await fetch('/api/mock/catalog', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(command),
        })
      ).status,
    body,
  );
const scenario = (page: Page, preset: string) =>
  page.addInitScript(
    (value) => sessionStorage.setItem('kurio.catalog.scenario', value),
    preset,
  );

test('REST, detalhe e parâmetros inválidos', async ({ page }) => {
  const network = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/nfts',
  );
  await page.goto('/');
  expect((await network).fromServiceWorker()).toBe(true);
  await expect(cards(page)).toHaveCount(9);
  await page.getByRole('link', { name: 'Emerald Ape #042' }).click();
  await expect(
    page.getByRole('heading', { name: 'Emerald Ape #042' }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Emerald Ape #042' }),
  ).toBeVisible();
  const statuses = await page.evaluate(async () =>
    Promise.all(
      ['/api/nfts?page=0', '/api/nfts/000'].map(
        async (url) => (await fetch(url)).status,
      ),
    ),
  );
  expect(statuses).toEqual([400, 404]);
  await page.goto('/nfts/000');
  await expect(
    page.getByRole('heading', { name: 'NFT não encontrado' }),
  ).toBeVisible();
});

test('filtros, ordenação, paginação parcial, histórico e busca vazia', async ({
  page,
}) => {
  await scenario(page, 'partial');
  await page.goto('/?page=3');
  await expect(cards(page)).toHaveCount(1);
  await page.reload();
  await expect(cards(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Página 2' }).click();
  await expect(cards(page)).toHaveCount(9);
  await page.goBack();
  await expect(cards(page)).toHaveCount(1);
  const mobile = await page
    .getByRole('button', { name: 'Abrir filtros' })
    .isVisible();
  if (mobile) await page.getByRole('button', { name: 'Abrir filtros' }).click();
  await page.getByRole('button', { name: 'Arte digital' }).click();
  await page.getByRole('button', { name: 'Ethereum' }).click();
  await (
    mobile
      ? page.getByRole('dialog')
      : page.getByRole('region', { name: 'Catálogo de NFTs' })
  )
    .getByRole('combobox', { name: /Ordenar por/ })
    .selectOption('price-asc');
  if (mobile)
    await page.getByRole('button', { name: 'Ver resultados' }).click();
  await expect(page).toHaveURL(/category=arte-digital.*network=ethereum/);
  await expect(cards(page).first()).toContainText('Golden Signal #160');
  const search = page.getByRole('searchbox', { name: 'Buscar NFTs' });
  await search.fill('não existe');
  await search.press('Enter');
  await expect(page.getByText('Nenhum NFT encontrado.')).toBeVisible();
});

test('falha de rede e recuperação', async ({ page }) => {
  await scenario(page, 'offline-once');
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Não foi possível');
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(cards(page)).toHaveCount(9);
  await expect(
    page.getByText('Não foi possível carregar o catálogo.'),
  ).toHaveCount(0);
});

test('skeleton e descarte de resposta obsoleta', async ({ page }) => {
  await scenario(page, 'out-of-order');
  await page.goto('/');
  await expect(cards(page)).toHaveCount(9);
  const search = page.getByRole('searchbox', { name: 'Buscar NFTs' });
  const pending = page.waitForRequest(
    (request) => new URL(request.url()).searchParams.get('q') === 'Emerald',
  );
  await search.fill('Emerald');
  await search.press('Enter');
  await pending;
  await expect(
    page.getByRole('list', { name: 'Carregando catálogo' }),
  ).toBeVisible();
  await search.fill('009');
  await search.press('Enter');
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).first()).toContainText('Sage Nomad #009');
  await page.evaluate(async () => {
    await fetch('/api/nfts?q=Emerald');
  });
  await expect(cards(page).first()).toContainText('Sage Nomad #009');
});

test('Socket.IO atualiza preços e disponibilidade e reconcilia após reconexão', async ({
  page,
}) => {
  await page.goto('/');
  await expect(cards(page)).toHaveCount(9);
  const card = cards(page).filter({ hasText: 'Sage Nomad #009' });
  await expect.poll(async () => action(page, { type: 'duplicate' })).toBe(204);
  expect(
    await action(page, {
      type: 'update',
      id: '009',
      price: '2.10',
      quantity: 0,
    }),
  ).toBe(204);
  await expect(card).toContainText('2.10 ETH');
  await expect(card).toContainText('Indisponível');
  const calls: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/nfts')
      calls.push(request.url());
  });
  expect(await action(page, { type: 'duplicate' })).toBe(204);
  expect(await action(page, { type: 'old' })).toBe(204);
  const detail = await page.evaluate(async () =>
    (await fetch('/api/nfts/009')).json(),
  );
  expect(detail).toMatchObject({
    version: 2,
    displayPriceEth: '2.10',
    available: false,
  });
  expect(calls).toHaveLength(0);
  expect(await action(page, { type: 'disconnect' })).toBe(204);
  expect(
    await action(page, {
      type: 'update',
      id: '009',
      price: '2.30',
      quantity: 4,
    }),
  ).toBe(204);
  await expect(card).toContainText('2.30 ETH');
  await expect(card).not.toContainText('Indisponível');
  expect(calls.length).toBeGreaterThan(0);
});

test('capturas e foco nas larguras da Home', async ({ page }, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium-desktop',
    'As quatro larguras são capturadas uma vez.',
  );
  for (const width of [390, 414, 768, 1440]) {
    await page.setViewportSize({ width, height: width >= 900 ? 1000 : 896 });
    await page.goto('/');
    await expect(cards(page)).toHaveCount(9);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images)
          .filter((image) => image.getClientRects().length > 0)
          .map(async (image) => {
            image.loading = 'eager';
            await image.decode();
          }),
      );
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const screenshot = testInfo.outputPath(`home-${width}.png`);
    await page.screenshot({
      path: screenshot,
      fullPage: width === 1440,
      animations: 'disabled',
    });
    await testInfo.attach(`Home ${width}px`, {
      path: screenshot,
      contentType: 'image/png',
    });
    if (width < 900) {
      const trigger = page.getByRole('button', { name: 'Abrir filtros' });
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).not.toBeVisible();
      await expect(trigger).toBeFocused();
      const footer = testInfo.outputPath(`footer-${width}.png`);
      await page
        .getByRole('contentinfo')
        .screenshot({ path: footer, animations: 'disabled' });
      await testInfo.attach(`Rodapé ${width}px`, {
        path: footer,
        contentType: 'image/png',
      });
    }
  }
});

test('distingue falha de revalidação com cards em cache', async ({ page }) => {
  await page.goto('/');
  await expect(cards(page)).toHaveCount(9);
  await page.evaluate(async () => {
    const mockModule = '/src/mocks/browser.ts';
    const { worker } = await import(mockModule);
    worker.stop();
    window.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(
    page.getByText('Não foi possível atualizar o catálogo.'),
  ).toBeVisible();
  await expect(cards(page)).toHaveCount(9);
  await expect(
    page.getByText('Não foi possível carregar o catálogo.'),
  ).toHaveCount(0);
  await page.evaluate(async () => {
    const mockModule = '/src/mocks/browser.ts';
    const { worker } = await import(mockModule);
    await worker.start();
  });
  await page
    .getByRole('button', { name: 'Tentar atualizar novamente' })
    .click();
  await expect(
    page.getByText('Não foi possível atualizar o catálogo.'),
  ).toHaveCount(0);
  await expect(cards(page)).toHaveCount(9);
});

test('setas respeitam os limites e sincronizam a página na URL', async ({
  page,
}) => {
  await page.goto('/');
  const previous = page.getByRole('button', { name: 'Página anterior' });
  const next = page.getByRole('button', { name: 'Próxima página' });
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();
  await next.click();
  await expect(page).toHaveURL(/(?:\?|&)page=2(?:&|$)/);
  await expect(page.getByRole('button', { name: 'Página 2' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(next).toBeDisabled();
  await previous.click();
  await expect(page.getByRole('button', { name: 'Página 1' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(previous).toBeDisabled();
});
