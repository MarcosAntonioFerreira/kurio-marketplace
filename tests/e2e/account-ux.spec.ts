import { expect, test, type Page } from '@playwright/test';

const password = 'KurioDemo2026!';
const toast = (page: Page) => page.locator('.kurio-notification');

async function credentials(page: Page, email: string) {
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('E-mail', { exact: true }).fill(email);
  await dialog.getByLabel('Senha', { exact: true }).fill(password);
  return dialog;
}

test('newsletter valida, limpa e apresenta notificação que pode ser fechada ou expirar', async ({
  page,
  hasTouch,
}) => {
  await page.clock.install();
  await page.goto('/');
  const email = page.getByRole('textbox', { name: 'E-mail para newsletter' });
  const send = page.getByRole('button', { name: 'Enviar', exact: true });
  await send.click();
  await expect(page.getByRole('alert')).toContainText(
    'Informe seu endereço de e-mail.',
  );
  await email.fill('inválido');
  await send.click();
  await expect(page.getByRole('alert')).toContainText(
    'Informe um endereço de e-mail válido.',
  );
  await email.fill('demo@example.test');
  await send.click();
  await expect(email).toHaveValue('');
  await expect(toast(page)).toContainText('Obrigado por se inscrever!');
  await expect(toast(page)).toContainText('Fique ligado!');
  if (hasTouch) {
    const notice = await toast(page).boundingBox();
    const dock = await page
      .getByRole('navigation', { name: 'Navegação móvel' })
      .boundingBox();
    expect(notice!.y + notice!.height).toBeLessThan(dock!.y);
  }
  await page.getByRole('button', { name: 'Fechar notificação' }).click();
  await expect(toast(page)).toHaveCount(0);
  await email.fill('demo@example.test');
  await send.click();
  await page.clock.runFor(4000);
  await expect(toast(page)).toHaveCount(0);
});

test('cadastro confirmado anuncia o primeiro nome após retornar, login comum não anuncia', async ({
  page,
}) => {
  await page.goto('/cadastro?next=%2F%3Fq%3DEmerald');
  let form = await credentials(page, 'ana@example.test');
  await form.getByLabel('Nome de usuário').fill('Marcos Silva');
  await form.getByLabel('Confirmar senha', { exact: true }).fill(password);
  await form.getByRole('button', { name: 'Criar perfil' }).click();
  await expect(form.getByRole('alert')).toContainText('Já existe uma conta');
  await expect(toast(page)).toHaveCount(0);
  form = await credentials(page, 'marcos@example.test');
  await form.getByRole('button', { name: 'Criar perfil' }).click();
  await expect(page).toHaveURL(/\?q=Emerald/);
  await expect(form).toHaveCount(0);
  await expect(toast(page)).toContainText('Parabéns, Marcos!');
  await expect(toast(page)).toContainText(
    'Bem-vindo à comunidade Kurio. Sua jornada no universo da arte digital começa agora!',
  );
  await page.goto('/login');
  form = await credentials(page, 'ana@example.test');
  await form.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Logado: Ana' })).toBeVisible();
  await expect(toast(page)).toHaveCount(0);
});

test('menu de conta permite teclado e toque, cancela ou confirma logout', async ({
  page,
  hasTouch,
}) => {
  await page.goto('/login');
  const form = await credentials(page, 'ana@example.test');
  await form.getByRole('button', { name: 'Entrar', exact: true }).click();
  const trigger = page.getByRole('button', { name: 'Logado: Ana' });
  const exit = page.getByRole('button', { name: 'Sair', exact: true });
  await expect(trigger).toBeVisible();
  if (!hasTouch) {
    await trigger.hover();
    await expect(exit).toBeVisible();
    await exit.hover();
    await expect(exit).toBeVisible();
    await trigger.press('ArrowDown');
    await expect(exit).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(exit).toHaveCount(0);
    await expect(trigger).toBeFocused();
  }
  await trigger.click();
  await expect(page.getByRole('link', { name: 'Meu perfil' })).toHaveAttribute(
    'href',
    '/perfil',
  );
  await page.getByRole('heading', { level: 1 }).click();
  await expect(exit).toHaveCount(0);
  await trigger.click();
  await exit.click();
  const confirm = page.getByRole('dialog', {
    name: 'Deseja sair da sua conta?',
  });
  await expect(confirm).toContainText(
    'Você poderá entrar novamente a qualquer momento.',
  );
  await expect(confirm.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await confirm.getByRole('button', { name: 'Cancelar' }).click();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await exit.click();
  await confirm.getByRole('button', { name: 'Sair da conta' }).click();
  const enter = page.getByRole('button', { name: 'Entrar', exact: true });
  await expect(enter).toBeVisible();
  await expect(enter).toBeFocused();
});

test('abrir e fechar autenticação preserva a Home e pausa o slide no desktop', async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch, 'A preservação do fundo é observável no desktop.');
  await page.addInitScript(() =>
    sessionStorage.setItem('kurio.catalog.scenario', 'partial'),
  );
  await page.clock.install();
  await page.goto(
    '/?category=arte-digital&network=ethereum&sort=price-desc&page=2',
  );
  const hero = page.locator('.home-hero');
  const grid = page.locator('.nft-grid[aria-label="NFTs encontrados"]');
  await expect(grid.getByRole('link').first()).toBeVisible();
  await page.getByRole('button', { name: 'Mostrar Neon Vessel' }).click();
  const imagePaths = () =>
    grid
      .locator('img')
      .evaluateAll((images) =>
        images.map((image) => image.getAttribute('src')),
      );
  const before = await imagePaths();
  const home = await page.locator('.kurio-home').elementHandle();
  const origin = page.url();
  await page.evaluate(() => window.scrollTo(0, 470));
  const scroll = await page.evaluate(() => window.scrollY);
  expect(scroll).toBeGreaterThan(0);
  await page.evaluate(() =>
    document
      .querySelector<HTMLButtonElement>('.desktop-header [data-auth-trigger]')
      ?.click(),
  );
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  expect(await home?.evaluate((element) => element.isConnected)).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  expect(await imagePaths()).toEqual(before);
  await page.clock.runFor(7000);
  await expect(hero.locator('button[aria-current="true"]')).toHaveAttribute(
    'aria-label',
    'Mostrar Neon Vessel',
  );
  await dialog.getByRole('link', { name: 'Criar conta', exact: true }).click();
  await expect(page).toHaveURL(/\/cadastro\?/);
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(origin);
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  expect(await home?.evaluate((element) => element.isConnected)).toBe(true);
  await expect(hero.locator('button[aria-current="true"]')).toHaveAttribute(
    'aria-label',
    'Mostrar Neon Vessel',
  );
});
