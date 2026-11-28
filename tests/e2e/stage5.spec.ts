import { expect, test, type Page } from '@playwright/test';

const demoPassword = 'KurioDemo2026!';
async function login(
  page: Page,
  email = 'ana@example.test',
  password = demoPassword,
) {
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('E-mail', { exact: true }).fill(email);
  await dialog.getByLabel('Senha', { exact: true }).fill(password);
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(dialog).toHaveCount(0);
}
async function scenario(page: Page, type: string) {
  expect(
    await page.evaluate(
      async (name) =>
        (
          await fetch('/api/mock/account', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ type: name }),
          })
        ).status,
      type,
    ),
  ).toBe(204);
}

test('proteção de perfil, avatar, validação da senha e persistência em outra aba', async ({
  page,
  context,
}) => {
  await page.goto('/perfil');
  await expect(page).toHaveURL(/\/login/);
  await login(page);
  await expect(
    page.getByRole('heading', { name: 'Perfil do colecionador' }),
  ).toBeVisible();
  await page.getByLabel('Nome de exibição').fill('Marcos Demo');
  await page
    .getByLabel('Arquivo do avatar')
    .setInputFiles('public/assets/nfts/nft-emerald-ape-042.png');
  await expect(
    page.getByRole('img', { name: 'Avatar', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Salvar perfil' }).click();
  await expect(page.getByText('Perfil atualizado')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Logado: Marcos' }),
  ).toBeVisible();

  const fillPassword = async (current: string) => {
    await page.getByLabel('Senha atual', { exact: true }).fill(current);
    await page.getByLabel('Nova senha', { exact: true }).fill('KurioNova2026!');
    await page
      .getByLabel('Confirmar nova senha', { exact: true })
      .fill('KurioNova2026!');
    await page.getByRole('button', { name: 'Salvar senha' }).click();
  };
  await fillPassword('incorreta');
  await expect(page.getByRole('alert')).toContainText(
    'A senha atual está incorreta.',
  );
  await fillPassword(demoPassword);
  await expect(page.getByText('Senha alterada')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Nome de exibição')).toHaveValue('Marcos Demo');
  const tab = await context.newPage();
  await tab.goto(new URL('/perfil', page.url()).href);
  await expect(tab).toHaveURL(/\/login/);
  await login(tab, 'ana@example.test', 'KurioNova2026!');
  await expect(tab.getByLabel('Nome de exibição')).toHaveValue('Marcos Demo');
  await expect(
    tab.getByRole('img', { name: 'Avatar', exact: true }),
  ).toBeVisible();
  await tab.close();
});

test('carteiras validam rede e duplicidades e permitem edição e remoção', async ({
  page,
  context,
}) => {
  await page.goto('/carteiras');
  await expect(page).toHaveURL(/\/login/);
  await login(page);
  const primary = page
    .locator('.wallet-slot')
    .filter({ has: page.getByRole('heading', { name: 'Carteira principal' }) });
  const secondary = page.locator('.wallet-slot').filter({
    has: page.getByRole('heading', { name: 'Carteira secundária' }),
  });
  const address = '0x1234567890abcdef1234567890abcdef12345678';
  async function fill(
    slot: typeof primary,
    nickname: string,
    value: string,
    network = 'ethereum',
  ) {
    await slot.getByLabel('Apelido da carteira').fill(nickname);
    await slot.getByLabel('Rede', { exact: true }).selectOption(network);
    await slot.getByLabel('Tipo de carteira').selectOption('MetaMask');
    await slot.getByLabel('Endereço da carteira', { exact: true }).fill(value);
    await slot.getByRole('button', { name: 'Salvar carteira' }).click();
  }
  await fill(primary, 'Principal demo', '0x123');
  await expect(primary.getByRole('alert')).toContainText('endereço válido');
  await fill(primary, 'Principal demo', address);
  await expect(primary.getByText(address)).toBeVisible();
  await secondary.getByRole('button', { name: 'Adicionar' }).click();
  await fill(secondary, 'Secundária demo', address);
  await expect(secondary.getByRole('alert')).toContainText(
    'Já existe uma carteira',
  );
  await fill(
    secondary,
    'Secundária demo',
    '11111111111111111111111111111111',
    'solana',
  );
  await expect(
    secondary.getByRole('strong').filter({ hasText: 'Secundária demo' }),
  ).toBeVisible();
  await page.reload();
  await expect(primary.getByText(address)).toBeVisible();
  const other = await context.newPage();
  try {
    await other.goto(new URL('/carteiras', page.url()).href);
    await login(other, 'caio@example.test');
    await expect(
      other.getByRole('heading', { name: 'Carteira principal' }),
    ).toBeVisible();
    await expect(other.getByText(address)).toHaveCount(0);
  } finally {
    await other.close();
  }
  await primary.getByRole('button', { name: 'Editar' }).click();
  await fill(primary, 'Carteira editada', address);
  await expect(
    primary.getByRole('strong').filter({ hasText: 'Carteira editada' }),
  ).toBeVisible();
  await primary.getByRole('button', { name: 'Remover carteira' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Cancelar' })
    .click();
  await expect(primary.getByText(address)).toBeVisible();
  await primary.getByRole('button', { name: 'Remover carteira' }).click();
  await page.getByRole('button', { name: 'Confirmar remoção' }).click();
  await expect(primary.getByText(address)).toHaveCount(0);
});

test('favoritos privados filtram e removem imediatamente, com isolamento', async ({
  page,
  hasTouch,
  context,
}) => {
  await page.goto('/');
  if (hasTouch)
    await page.getByRole('link', { name: 'NFTs favoritos' }).click();
  else await page.goto('/favoritos');
  await expect(page).toHaveURL(/\/login/);
  await login(page, 'caio@example.test');
  const list = page.getByRole('list', { name: 'NFTs favoritos' });
  await expect(
    list.getByRole('link', { name: 'Sage Nomad #009' }),
  ).toBeVisible();
  await page.reload();
  await expect(list.getByRole('link')).toHaveCount(1);
  await list
    .getByRole('button', { name: 'Remover Sage Nomad #009 dos favoritos' })
    .click();
  await expect(
    page.getByText(/Você ainda não tem NFTs favoritos/),
  ).toBeVisible();
  const tab = await context.newPage();
  await tab.goto(new URL('/favoritos', page.url()).href);
  await login(tab, 'ana@example.test');
  await expect(
    tab.getByText(/Você ainda não tem NFTs favoritos/),
  ).toBeVisible();
  await tab.goto(new URL('/nfts/042', page.url()).href);
  await tab.getByRole('button', { name: 'Favoritar Emerald Ape #042' }).click();
  await expect(
    tab.getByRole('button', { name: 'Remover Emerald Ape #042 dos favoritos' }),
  ).toBeEnabled();
  await tab.goto(new URL('/favoritos', page.url()).href);
  await expect(
    tab.getByRole('link', { name: 'Emerald Ape #042' }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText(/Você ainda não tem NFTs favoritos/),
  ).toBeVisible();
  await tab.close();
});

test('perfil recupera falha transitória e respeita expiração da sessão', async ({
  page,
}) => {
  await page.goto('/perfil');
  await expect(page).toHaveURL(/\/login/);
  await scenario(page, 'fail-private');
  await login(page);
  await expect(page.getByRole('alert')).toContainText(
    'Não foi possível carregar o perfil.',
  );
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(page.getByLabel('Nome de exibição')).toHaveValue('Ana');
  await scenario(page, 'expire');
  await page.getByRole('button', { name: 'Salvar perfil' }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByLabel('Nome de exibição')).toHaveCount(0);
});

test('captura perfil e carteiras e confere ajustes do catálogo', async ({
  page,
  hasTouch,
}, info) => {
  test.skip(hasTouch, 'As capturas já cobrem as quatro larguras.');
  await page.goto('/perfil');
  await expect(page).toHaveURL(/\/login/);
  await login(page);
  for (const width of [390, 414, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [route, title] of [
      ['perfil', 'Perfil do colecionador'],
      ['carteiras', 'Carteira principal'],
    ]) {
      await page.goto('/' + route);
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      const path = info.outputPath(route + '-' + width + '.png');
      await page.screenshot({ path, fullPage: true });
      await info.attach(route + ' ' + width, {
        path,
        contentType: 'image/png',
      });
    }
  }
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Mostrar Sage Nomad' }).click();
  await expect(
    page.locator('.hero-slide[data-active="true"] img'),
  ).toHaveJSProperty('naturalWidth', 620);
  const badge = page.locator('.nft-art .nft-badge');
  await expect(badge).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/nfts/042');
  await expect(page.getByRole('button', { name: 'Imagem 1 de 4' })).toHaveCSS(
    'border-top-width',
    '2px',
  );
});

test('migra conta legada e recupera cadastro após iniciar uma sessão nova', async ({
  page,
  browser,
  context,
}) => {
  await page.goto('/cadastro');
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Nome de usuário').fill('Conta Persistente');
  await dialog
    .getByLabel('E-mail', { exact: true })
    .fill('persistente@example.test');
  await dialog.getByLabel('Senha', { exact: true }).fill(demoPassword);
  await dialog
    .getByLabel('Confirmar senha', { exact: true })
    .fill(demoPassword);
  await dialog.getByRole('button', { name: 'Criar perfil' }).click();
  await expect(
    page.getByRole('button', { name: 'Logado: Conta' }),
  ).toBeVisible();
  const origin = new URL(page.url()).origin;
  await page.evaluate(() => {
    const data = localStorage.getItem('kurio.account.v2');
    if (!data) throw new Error('Estado da conta ausente.');
    sessionStorage.setItem('kurio.account.v1', data);
    localStorage.removeItem('kurio.account.v2');
  });
  await page.goto('/perfil');
  await expect(page.getByLabel('Nome de exibição')).toHaveValue(
    'Conta Persistente',
  );
  expect(
    await page.evaluate(() => sessionStorage.getItem('kurio.account.v1')),
  ).toBeNull();

  const saved = await context.storageState();
  const reopened = await browser.newContext({ storageState: saved });
  try {
    const tab = await reopened.newPage();
    await tab.goto(origin + '/perfil');
    await expect(tab).toHaveURL(/\/login/);
    await login(tab, 'persistente@example.test');
    await expect(tab.getByLabel('Nome de exibição')).toHaveValue(
      'Conta Persistente',
    );
  } finally {
    await reopened.close();
  }
});
