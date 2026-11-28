import { expect, test, type Page } from '@playwright/test';

const password = 'KurioDemo2026!';
const demo = (name: string) => `${name}@example.test`;
const dialog = (page: Page) => page.getByRole('dialog');
const favorite = (page: Page, name = 'Emerald Ape #042') =>
  page.getByRole('button', {
    name: new RegExp(`^(Favoritar |Remover )${name}`),
  });
const enter = (page: Page) =>
  page.getByRole('button', { name: 'Entrar', exact: true });
async function scenario(
  page: Page,
  type: string,
  scope = 'account',
  data = {},
) {
  const status = await page.evaluate(
    async ({ type, scope, data }) =>
      (
        await fetch(`/api/mock/${scope}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ type, ...data }),
        })
      ).status,
    { type, scope, data },
  );
  expect(status).toBe(204);
}

async function login(page: Page, email: string, secret = password) {
  await dialog(page).getByLabel('E-mail', { exact: true }).fill(email);
  await dialog(page).getByLabel('Senha', { exact: true }).fill(secret);
  await dialog(page)
    .getByRole('button', { name: 'Entrar', exact: true })
    .click();
}

test('detalhe preserva a edição e limita a quantidade nas atualizações Socket.IO', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Emerald Ape #042' }).click();
  await expect(page).toHaveURL(/\/nfts\/042$/);
  await expect(
    page.getByRole('heading', { name: 'Emerald Ape #042' }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('button', { name: '1/1', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: '1/10', exact: true }).click();
  await expect(
    page
      .getByText('1.59 ETH', { exact: true })
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
  const increment = page.getByRole('button', { name: 'Aumentar quantidade' });
  await increment.click();
  await expect(increment).toBeDisabled();
  await page.getByRole('button', { name: '1/50', exact: true }).click();
  await increment.click();
  await increment.click();

  await scenario(page, 'update', 'catalog', {
    id: '042',
    price: '1.91',
    quantity: 1,
  });
  await expect(page.getByLabel('Quantidade selecionada')).toHaveText('1');
  await expect(
    page
      .getByText('1.91 ETH', { exact: true })
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
  await expect(increment).toBeDisabled();
  await scenario(page, 'duplicate', 'catalog');
  await scenario(page, 'old', 'catalog');
  await scenario(page, 'update', 'catalog', {
    id: '042',
    price: '1.99',
    quantity: 0,
  });
  await expect(page.getByLabel('Quantidade selecionada')).toHaveText('0');
  await expect(
    page.getByRole('button', { name: '1/50', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByRole('button', { name: 'Comprar NFT' }),
  ).toBeDisabled();
});

test('detalhe trata falha de transporte e recupera no retry', async ({
  page,
}) => {
  await page.addInitScript(() =>
    sessionStorage.setItem('kurio.catalog.scenario', 'offline-once'),
  );
  await page.goto('/nfts/042');
  await expect(page.getByRole('alert')).toContainText(
    'Não foi possível carregar o NFT.',
  );
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(
    page.getByRole('heading', { name: 'Emerald Ape #042' }),
  ).toBeVisible();
});

test('login inválido, campos, retomada do favorito e sessão após refresh', async ({
  page,
}) => {
  await page.goto('/?q=Emerald');
  await favorite(page).click();
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\?q=Emerald/);
  await expect(favorite(page)).toBeFocused();
  await favorite(page).click();
  await dialog(page)
    .getByRole('button', { name: 'Entrar', exact: true })
    .click();
  await expect(
    dialog(page).getByLabel('E-mail', { exact: true }),
  ).toHaveAttribute('aria-invalid', 'true');
  await login(page, demo('ana'), 'senha-incorreta');
  await expect(dialog(page).getByRole('alert')).toContainText(
    'E-mail ou senha incorretos.',
  );
  await dialog(page).getByRole('button', { name: 'Mostrar senha' }).click();
  await expect(
    dialog(page).getByLabel('Senha', { exact: true }),
  ).toHaveAttribute('type', 'text');
  await login(page, demo('ana'));
  await expect(page).toHaveURL(/\?q=Emerald/);
  await expect(favorite(page)).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(favorite(page)).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: 'Emerald Ape #042' }).click();
  await expect(favorite(page)).toHaveAttribute('aria-pressed', 'true');
});

async function fillRegistration(page: Page, email: string, confirm = password) {
  await dialog(page).getByLabel('Nome de usuário').fill('Colecionador Demo');
  await dialog(page).getByLabel('E-mail', { exact: true }).fill(email);
  await dialog(page).getByLabel('Senha', { exact: true }).fill(password);
  await dialog(page)
    .getByLabel('Confirmar senha', { exact: true })
    .fill(confirm);
  await dialog(page)
    .getByRole('button', { name: 'Criar perfil', exact: true })
    .click();
}

test('cadastro valida confirmação, retorna conflito e persiste sem senha em claro', async ({
  page,
}) => {
  await page.goto('/cadastro');
  await fillRegistration(page, demo('ana'), 'divergente');
  await expect(
    dialog(page).getByText('As senhas precisam coincidir.'),
  ).toBeVisible();
  await fillRegistration(page, demo('ana'));
  await expect(dialog(page).getByRole('alert')).toContainText(
    'Já existe uma conta',
  );
  await fillRegistration(page, demo('nova'));
  await expect(dialog(page)).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Logado: Colecionador' }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Logado: Colecionador' }),
  ).toBeVisible();
  const session = await page.evaluate(async () => {
    const response = await fetch('/api/session');
    return {
      value: await response.json(),
      state: sessionStorage.getItem('kurio.account.v1'),
    };
  });
  expect(session.value.user).toEqual(
    expect.objectContaining({ email: demo('nova') }),
  );
  expect(JSON.stringify(session.value)).not.toMatch(/password|verifier|salt/);
  expect(session.state).not.toContain(password);
});

test('favoritos fazem rollback de adição e remoção e isolam duas contas', async ({
  page,
}) => {
  await page.goto('/');
  await enter(page).click();
  await login(page, demo('ana'));
  const emerald = favorite(page);
  await expect(emerald).toBeEnabled();
  await scenario(page, 'fail-add');
  await emerald.click();
  await expect(emerald).toHaveAttribute('aria-pressed', 'true');
  await expect(emerald).toHaveAttribute('aria-pressed', 'false');
  await expect(
    page.getByText('Não foi possível atualizar os favoritos.'),
  ).toBeAttached();
  await emerald.click();
  await expect(emerald).toBeEnabled();
  await expect(emerald).toHaveAttribute('aria-pressed', 'true');

  await scenario(page, 'fail-remove');
  await emerald.click();
  await expect(emerald).toHaveAttribute('aria-pressed', 'false');
  await expect(emerald).toHaveAttribute('aria-pressed', 'true');
  await emerald.click();
  await expect(emerald).toBeEnabled();
  await expect(emerald).toHaveAttribute('aria-pressed', 'false');
  await emerald.click();
  await expect(emerald).toBeEnabled();
  await page.getByRole('button', { name: /^Logado:/ }).click();
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(enter(page)).toBeVisible();
  const unauth = await page.evaluate(
    async () => (await fetch('/api/favorites')).status,
  );
  expect(unauth).toBe(401);

  await enter(page).click();
  await login(page, demo('caio'));
  await expect(favorite(page, 'Sage Nomad #009')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(emerald).toHaveAttribute('aria-pressed', 'false');
});

test('expiração preserva a intenção e respostas privadas atrasadas não cruzam sessão', async ({
  page,
}) => {
  await page.goto('/');
  await expect(enter(page)).toBeEnabled();
  await scenario(page, 'delay-read');
  await enter(page).click();
  const read = page.waitForRequest(
    (request) =>
      request.method() === 'GET' &&
      new URL(request.url()).pathname === '/api/favorites',
  );
  await login(page, demo('caio'));
  await read;
  await page.getByRole('button', { name: /^Logado:/ }).click();
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await enter(page).click();
  await login(page, demo('ana'));
  await expect(favorite(page, 'Sage Nomad #009')).toBeEnabled();
  await expect(favorite(page, 'Sage Nomad #009')).toHaveAttribute(
    'aria-pressed',
    'false',
  );

  await scenario(page, 'expire');
  await favorite(page).click();
  await expect(dialog(page)).toBeVisible();
  await login(page, demo('ana'));
  await expect(favorite(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(favorite(page, 'Sage Nomad #009')).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('capturas de detalhe e autenticação nas quatro larguras', async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== 'chromium-desktop',
    'Capturas em quatro viewports executadas uma vez.',
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [390, 414, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 1440 ? 1080 : 896 });
    for (const [name, path] of [
      ['detalhe', '/nfts/042'],
      ['login', '/login'],
      ['cadastro', '/cadastro'],
    ]) {
      await page.goto(path);
      if (name === 'detalhe')
        await expect(
          page.getByRole('heading', { name: 'Emerald Ape #042' }),
        ).toBeVisible();
      else {
        await expect(dialog(page)).toBeVisible();
        if (width >= 900)
          await expect(
            page
              .locator(
                '.auth-background ul[aria-label="NFTs encontrados"] .nft-card',
              )
              .first(),
          ).toBeVisible();
      }
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          [...document.images]
            .filter((image) => image.getClientRects().length)
            .map(async (image) => {
              image.loading = 'eager';
              await image.decode();
            }),
        );
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      const screenshot = info.outputPath(`${name}-${width}.png`);
      await page.screenshot({ path: screenshot, animations: 'disabled' });
      await info.attach(`${name} ${width}px`, {
        path: screenshot,
        contentType: 'image/png',
      });
    }
  }
});

test('galeria, dados ausentes e grupos da coleção respeitam os dados do NFT', async ({
  page,
}) => {
  await page.goto('/nfts/042');
  const gallery = page.getByLabel('Galeria do NFT');
  await expect(gallery.getByRole('button')).toHaveCount(4);
  const second = gallery.getByRole('button', { name: 'Imagem 2 de 4' });
  await second.click();
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Óculos, Esmeralda, Raro')).toBeVisible();
  const related = page.getByRole('region', { name: 'Mais desta coleção' });
  await expect(related.getByRole('link', { name: /Sage Nomad/ })).toBeVisible();
  await related.getByRole('button', { name: 'Grupo 2 da coleção' }).click();
  await expect(
    related.getByRole('button', { name: 'Grupo 2 da coleção' }),
  ).toHaveAttribute('aria-current', 'true');
  await expect(related.getByRole('link', { name: /Sage Nomad/ })).toHaveCount(
    0,
  );
  await page.goto('/nfts/088');
  await expect(
    page.getByRole('heading', { name: 'Ivory Baron #088' }),
  ).toBeVisible();
  await expect(gallery.getByRole('button')).toHaveCount(1);
  await expect(page.getByText('Não informados')).toBeVisible();
  await expect(
    page.getByRole('definition').filter({ hasText: 'Ethereum' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Avaliações de colecionadores' })
    .click();
  await expect(page.getByText('Nenhuma avaliação disponível.')).toBeVisible();
});
