import { expect, test } from '@playwright/test';

test('carrossel avança a cada seis segundos e volta ao primeiro slide', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/');
  for (const [index, name] of [
    'Emerald Ape',
    'Neon Vessel',
    'Sage Nomad',
    'Emerald Ape',
  ].entries()) {
    await expect(
      page.getByRole('button', { name: `Mostrar ${name}` }),
    ).toHaveAttribute('aria-current', 'true');
    await expect(
      page.getByRole('img', { name, exact: true }).first(),
    ).toBeVisible();
    if (index === 3) break;
    await page.clock.runFor(6000);
  }
});

test('pausa por interação, reinicia após navegação manual e permite controlar a reprodução', async ({
  page,
}, testInfo) => {
  await page.clock.install();
  await page.goto('/');
  const emerald = page.getByRole('button', { name: 'Mostrar Emerald Ape' });
  const neon = page.getByRole('button', { name: 'Mostrar Neon Vessel' });
  const sage = page.getByRole('button', { name: 'Mostrar Sage Nomad' });
  await expect(emerald).toHaveAttribute('aria-current', 'true');
  await page.clock.runFor(3000);
  if (testInfo.project.name === 'chromium-desktop') {
    await neon.hover();
    await page.clock.runFor(6500);
    await expect(emerald).toHaveAttribute('aria-current', 'true');
  }
  await neon.focus();
  await neon.press('Enter');
  await expect(neon).toHaveAttribute('aria-current', 'true');
  await page.clock.runFor(6500);
  await expect(neon).toHaveAttribute('aria-current', 'true');

  const search = page.getByRole('searchbox', { name: 'Buscar NFTs' });
  await search.focus();
  await page.mouse.move(1, 1);
  await page.clock.runFor(5500);
  await expect(neon).toHaveAttribute('aria-current', 'true');
  await page.clock.runFor(500);
  await expect(sage).toHaveAttribute('aria-current', 'true');

  await page.getByRole('button', { name: 'Pausar carrossel' }).press('Enter');
  await search.focus();
  await page.mouse.move(1, 1);
  await page.clock.runFor(6500);
  await expect(sage).toHaveAttribute('aria-current', 'true');
  await page
    .getByRole('button', { name: 'Reproduzir carrossel' })
    .press('Enter');
  await search.focus();
  await page.mouse.move(1, 1);
  await page.clock.runFor(6000);
  await expect(emerald).toHaveAttribute('aria-current', 'true');
});

test('movimento reduzido inicia com reprodução pausada', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Reproduzir carrossel' }),
  ).toBeVisible();
  await page.clock.runFor(7000);
  await expect(
    page.getByRole('button', { name: 'Mostrar Emerald Ape' }),
  ).toHaveAttribute('aria-current', 'true');
  await page.getByRole('button', { name: 'Mostrar Sage Nomad' }).click();
  await expect(
    page.getByRole('button', { name: 'Mostrar Sage Nomad' }),
  ).toHaveAttribute('aria-current', 'true');
});

test('rodapé e editorial preservam a composição com newsletter local', async ({
  page,
}) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByText('contato@email.com')).toBeVisible();
  await expect(footer.getByText('+55 11 4002 8922')).toBeVisible();
  await expect(footer.locator('.social-icons img')).toHaveCount(5);
  await expect(footer.getByPlaceholder('digite seu e-mail...')).toBeEnabled();
  if (await page.getByRole('complementary').isVisible()) {
    await expect(
      page.getByRole('heading', { name: 'Diário da Cunhagem' }),
    ).toBeVisible();
    await expect(page.getByText('Ler mais →', { exact: true })).toHaveCount(4);
  }
});

test('indicadores têm área de toque e só escalam com hover real', async ({
  page,
  hasTouch,
}) => {
  await page.goto('/');
  const indicator = page.getByRole('button', { name: 'Mostrar Neon Vessel' });
  const box = await indicator.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
  if (hasTouch) {
    await indicator.tap();
    await expect(indicator).toHaveCSS('scale', 'none');
  } else {
    await indicator.hover();
    await expect(indicator).toHaveCSS('scale', '1.05');
    await page.mouse.move(1, 1);
    await expect(indicator).toHaveCSS('scale', 'none');
  }
});

test('banners promocionais seguem a composição desktop e o recorte mobile', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  const banners = page.getByRole('region', {
    name: 'Destaques da Kurio',
    includeHidden: true,
  });
  if (testInfo.project.name === 'chromium-mobile') {
    await expect(banners).toBeHidden();
    return;
  }

  await expect(
    banners.getByRole('heading', {
      name: 'Lançamentos gênesis de edição limitada',
    }),
  ).toBeVisible();
  await expect(
    banners.getByRole('heading', {
      name: 'Arte digital selecionada e muito mais',
    }),
  ).toBeVisible();
  const links = banners.getByRole('link', { name: 'Explorar' });
  await expect(links).toHaveCount(2);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('href', '#catalogo');
    const arrow = link.locator('img');
    await expect(arrow).toHaveAttribute(
      'src',
      '/assets/icons/arrow-right-button-icon.svg',
    );
    await expect(arrow).toBeVisible();
    await expect(arrow).toHaveJSProperty('naturalWidth', 13);
  }
  const path = testInfo.outputPath('banners-promocionais.png');
  await banners.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('Banners promocionais desktop', {
    path,
    contentType: 'image/png',
  });
});
