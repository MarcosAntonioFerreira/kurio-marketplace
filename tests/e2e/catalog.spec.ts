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

test('fixture padrão preserva os originais e permite filtros combinados', async ({
  page,
}) => {
  await page.goto('/');
  await expect(cards(page)).toHaveCount(9);
  const result = await page.evaluate(async () => {
    async function list(search = '') {
      const response = await fetch('/api/nfts' + search);
      if (!response.ok)
        throw new Error('Falha na listagem: ' + response.status);
      const { items, totalItems, facets } = await response.json();
      return {
        ids: items.map((item: { id: string }) => item.id),
        totalItems,
        facets,
      };
    }
    return await Promise.all([
      list(),
      list('?category=arte-3d&network=polygon'),
      list('?category=arte-3d&network=polygon&maxPriceEth=1'),
      list('?category=arte-3d&network=ethereum'),
      list('?category=fotografia&network=solana'),
      list('?category=musica&segment=trending'),
    ]);
  });
  const [first, multiple, single, emptyNetwork, emptyCategory, trending] =
    result;
  expect(first.ids).toEqual([
    '042',
    '009',
    '552',
    '118',
    '314',
    '088',
    '207',
    '071',
    '160',
  ]);
  expect(first.totalItems).toBe(24);
  expect(Object.keys(first.facets.categories)).toHaveLength(9);
  expect(first.facets.networks).toEqual({
    ethereum: 14,
    polygon: 5,
    solana: 5,
  });
  expect(multiple.ids).toEqual(['407', '408']);
  expect(single.ids).toEqual(['408']);
  expect(emptyNetwork.ids).toEqual([]);
  expect(emptyCategory.ids).toEqual([]);
  expect(trending.ids).toEqual(['405']);
});

test('Freykong esgotado é bloqueado no detalhe e pela API do carrinho', async ({
  page,
}) => {
  await page.goto('/nfts/413');
  await expect(
    page.getByRole('heading', { name: 'Freykong #413' }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Comprar NFT' }),
  ).toBeDisabled();
  const result = await page.evaluate(async () => {
    const detail = await (await fetch('/api/nfts/413')).json();
    const status = await Promise.all(
      detail.editions.map(
        async (edition: { id: string }) =>
          (
            await fetch('/api/cart/items', {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'X-Kurio-Visitor': crypto.randomUUID(),
              },
              body: JSON.stringify({
                nftId: '413',
                editionId: edition.id,
                quantity: 1,
              }),
            })
          ).status,
      ),
    );
    return { available: detail.available, status };
  });
  expect(result).toEqual({ available: false, status: [409, 409] });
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
  expect(await action(page, { type: 'fail-list' })).toBe(204);
  expect(await action(page, { type: 'disconnect' })).toBe(204);
  await expect(
    page.getByText('Não foi possível atualizar o catálogo.'),
  ).toBeVisible();
  await expect(cards(page)).toHaveCount(9);
  await expect(
    page.getByText('Não foi possível carregar o catálogo.'),
  ).toHaveCount(0);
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
  await expect(cards(page)).toHaveCount(9);
  await next.click();
  await expect(page).toHaveURL(/(?:\?|&)page=3(?:&|$)/);
  await expect(cards(page)).toHaveCount(6);
  await expect(next).toBeDisabled();
  await previous.click();
  await previous.click();
  await expect(page.getByRole('button', { name: 'Página 1' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(previous).toBeDisabled();
});

test('limpar filtros preserva busca, ordenacao e segmento', async ({
  page,
}) => {
  await page.goto(
    '/?q=Kong&category=arte-3d&network=polygon&minPriceEth=0.5&maxPriceEth=3&sort=price-desc&segment=all',
  );
  await expect(cards(page)).toHaveCount(1);
  const drawer = page.getByRole('button', { name: 'Abrir filtros' });
  if (await drawer.isVisible()) await drawer.click();
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  const apply = page.getByRole('button', { name: 'Ver resultados' });
  if (await apply.isVisible()) await apply.click();
  await expect(page).toHaveURL(
    /q=Kong.*sort=price-desc|sort=price-desc.*q=Kong/,
  );
  expect(new URL(page.url()).searchParams.has('network')).toBe(false);
  expect(new URL(page.url()).searchParams.has('minPriceEth')).toBe(false);
  await page.reload();
  await expect(cards(page)).toHaveCount(7);
});

test('baselines de Home e detalhe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(cards(page)).toHaveCount(9);
  await expect(page).toHaveScreenshot('home.png', { animations: 'disabled' });
  await page.goto('/nfts/042');
  await expect(
    page.getByRole('heading', { name: 'Emerald Ape #042' }),
  ).toBeVisible();
  await expect(page).toHaveScreenshot('detalhe.png', {
    animations: 'disabled',
  });
});

test('equivalencias de rede preservam o preco canonico em ETH', async ({
  page,
}) => {
  await page.goto('/nfts/408');
  await expect(
    page.getByText('≈ 760 POL (simulado)', { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByLabel('Preço da edição')).toHaveText('0.76 ETH');
  await page.goto('/nfts/414');
  await expect(
    page.getByText('≈ 3.875 SOL (simulado)', { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByLabel('Preço da edição')).toHaveText('0.31 ETH');
  await page.getByRole('button', { name: 'Comprar NFT' }).click();
  await expect(
    page.getByText('≈ 3.875 SOL (simulado)', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('0.315 ETH', { exact: true })).toBeVisible();
});

test('formulario de faixa associa o erro aos dois campos e aceita teclado', async ({
  page,
}) => {
  await page.goto('/');
  await expect(cards(page)).toHaveCount(9);
  const drawer = page.getByRole('button', { name: 'Abrir filtros' });
  if (await drawer.isVisible()) await drawer.press('Enter');
  const minimum = page.getByRole('textbox', { name: 'Preço mínimo em ETH' });
  const maximum = page.getByRole('textbox', { name: 'Preço máximo em ETH' });
  await minimum.fill('3');
  await maximum.fill('1');
  await maximum.press('Enter');
  await expect(minimum).toHaveAccessibleDescription(
    'Informe uma faixa válida em ETH.',
  );
  await expect(maximum).toHaveAccessibleDescription(
    'Informe uma faixa válida em ETH.',
  );
  await page.getByRole('button', { name: 'Limpar filtros' }).press('Enter');
  await expect(minimum).toHaveValue('');
  await expect(maximum).toHaveValue('');
  if (await drawer.isVisible()) {
    await page.keyboard.press('Escape');
    await expect(drawer).toBeFocused();
  }
});
