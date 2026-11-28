import { expect, test } from '@playwright/test';

test('viewport mobile preserva zoom manual e campos de 16 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 850 });
  await page.goto('/');
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    'content',
    'width=device-width, initial-scale=1.0, viewport-fit=cover',
  );
  const search = page
    .getByRole('searchbox', { name: 'Buscar NFTs' })
    .filter({ visible: true });
  await expect(search).toHaveCSS('font-size', '16px');
  await search.focus();
  expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1);

  await page.getByRole('button', { name: 'Abrir filtros' }).click();
  const drawer = page.locator('.filter-drawer');
  await expect(drawer).toHaveCSS('height', '850px');
  await page.setViewportSize({ width: 393, height: 650 });
  await expect(drawer).toHaveCSS('height', '650px');
  for (const input of await drawer.locator('input, select').all()) {
    await expect(input).toHaveCSS('font-size', '16px');
  }

  await page.goto('/login');
  const email = page.getByRole('textbox', { name: 'E-mail' });
  await expect(email).toHaveCSS('font-size', '16px');
  await expect(page.getByLabel('Senha', { exact: true })).toHaveCSS(
    'font-size',
    '16px',
  );
  await expect(page.locator('.auth-dialog')).toHaveCSS('height', '650px');
});

for (const width of [375, 390, 393, 414, 430, 768, 1440]) {
  test(`catálogo respeita as colunas em ${width}px`, async ({
    page,
  }, testInfo) => {
    const phone = width < 600;
    await page.setViewportSize({ width, height: phone ? 850 : 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const cards = page.getByRole('list', { name: 'NFTs encontrados' });
    await expect(cards.locator('li').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.screenshot({ path: testInfo.outputPath(`home-${width}.png`) });
    await cards.scrollIntoViewIfNeeded();

    const geometry = await cards.evaluate((grid) => {
      const rect = (element: Element) => element.getBoundingClientRect();
      const items = [...grid.querySelectorAll(':scope > li')];
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
        stagger: rect(items[1]).top - rect(items[0]).top,
        invalid: items.flatMap((card) => {
          const column = rect(card);
          return [
            ...card.querySelectorAll(
              '.nft-image, .nft-art, .nft-art img, .favorite-button',
            ),
          ]
            .filter((element) => {
              const box = rect(element);
              return box.left < column.left - 1 || box.right > column.right + 1;
            })
            .map((element) => element.className || element.tagName);
        }),
      };
    });
    expect(geometry.invalid).toEqual([]);
    expect(geometry.overflow).toBeLessThanOrEqual(1);
    expect(geometry.columns).toBe(phone ? 2 : 3);
    expect(geometry.stagger).toBeCloseTo(phone ? 30 : 0, 0);
    if (width < 900) {
      const dock = page.getByRole('navigation', { name: 'Navegação móvel' });
      await expect(dock).toBeVisible();
      const box = (await dock.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(-1);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
    }
  });
}
