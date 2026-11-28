import { expect, test, type Page } from '@playwright/test';

async function mock(
  page: Page,
  resource: string,
  input: Record<string, unknown>,
) {
  const status = await page.evaluate(
    async ({ resource, input }) =>
      (
        await fetch('/api/mock/' + resource, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        })
      ).status,
    { resource, input },
  );
  expect(status).toBe(204);
}

async function cart(page: Page) {
  await page.goto('/nfts/042');
  await page.getByRole('button', { name: 'Comprar NFT' }).click();
  await expect(
    page.getByRole('heading', { name: 'Carrinho de NFTs' }),
  ).toBeVisible();
}
async function signIn(page: Page) {
  await page.getByLabel('E-mail', { exact: true }).fill('ana@example.test');
  await page.getByLabel('Senha', { exact: true }).fill('KurioDemo2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}
async function savedWallet(page: Page) {
  const status = await page.evaluate(async () => {
    const session = await (await fetch('/api/session')).json();
    return (
      await fetch('/api/wallets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Kurio-Session': session.id,
        },
        body: JSON.stringify({
          name: 'Principal',
          nickname: 'Minha carteira',
          profileName: 'Ana',
          email: 'ana@example.test',
          network: 'ethereum',
          provider: 'MetaMask',
          address: '0x1234567890123456789012345678901234567890',
          ens: '',
          alternate: '',
          referral: '',
          role: 'primary',
        }),
      })
    ).status;
  });
  expect(status).toBe(201);
}
async function payment(page: Page) {
  await cart(page);
  await page.getByRole('link', { name: 'Continuar para pagamento' }).click();
  await signIn(page);
  await expect(
    page.getByRole('heading', { name: 'Pagamento com carteira' }),
  ).toBeVisible();
  await savedWallet(page);
  await page.reload();
  await page.getByRole('radio', { name: /Minha carteira/ }).check();
}

test('carrinho persiste, aplica cupom e remove itens', async ({ page }) => {
  await cart(page);
  await page.getByRole('button', { name: /Aumentar quantidade/ }).click();
  await expect(page.getByLabel(/Quantidade de/)).toHaveText('2');
  await expect(
    page.getByRole('link', { name: 'Carrinho, 2 itens', exact: true }),
  ).toBeVisible();
  await page.getByLabel('Cupom', { exact: true }).fill('EXPIRADO');
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.getByRole('alert')).toContainText('Cupom expirado');
  await page.getByLabel('Cupom', { exact: true }).fill('KURIO10');
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(
    page.getByRole('button', { name: 'Remover cupom' }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/Quantidade de/)).toHaveText('2');
  await expect(
    page.getByRole('link', { name: 'Carrinho, 2 itens', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Remover', exact: true }).click();
  await expect(page.getByText('Seu carrinho está vazio.')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Carrinho', exact: true }),
  ).toBeVisible();
});

test('falha de revalidação mantém itens e bloqueia pagamento até recuperar', async ({
  page,
}) => {
  await cart(page);
  await mock(page, 'checkout', { type: 'fail-cart' });
  await mock(page, 'catalog', {
    type: 'update',
    id: '042',
    price: '1.50',
    quantity: 3,
  });
  await expect(page.getByRole('alert')).toContainText(
    'Não foi possível atualizar a cotação',
  );
  await expect(page.getByLabel(/Quantidade de/)).toHaveText('1');
  await expect(
    page.getByRole('link', { name: 'Continuar para pagamento' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Continuar para pagamento' }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(
    page.getByRole('link', { name: 'Continuar para pagamento' }),
  ).toBeVisible();
});

test('compra recupera mesma tentativa e exibe recibo confirmado', async ({
  page,
}) => {
  await payment(page);
  await mock(page, 'checkout', { type: 'timeout' });
  await page.getByRole('radio', { name: 'MetaMask' }).check();
  await page.getByRole('button', { name: 'Confirmar compra' }).click();
  await expect(
    page.getByText('Revise os valores e confirme novamente.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar compra' }).click();
  await expect(page.getByRole('alert')).toContainText(
    'Retome a mesma tentativa',
  );
  await page.reload();
  await page.getByRole('button', { name: 'Retomar pedido' }).click();
  await expect(
    page.getByRole('heading', { name: 'Compra confirmada!' }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Transação: KURIO-/)).toBeVisible();
  await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
  await expect(page.getByText('Seu carrinho está vazio.')).toBeVisible();
});

test('atualização via socket impede finalizar item esgotado', async ({
  page,
}) => {
  await payment(page);
  await page.getByRole('button', { name: 'Confirmar compra' }).click();
  await expect(
    page.getByText('Revise os valores e confirme novamente.'),
  ).toBeVisible();
  await mock(page, 'catalog', {
    type: 'update',
    id: '042',
    price: '1.50',
    quantity: 0,
  });
  await expect(
    page.getByText('Revise a disponibilidade no carrinho.'),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Confirmar compra' }),
  ).toBeDisabled();
});

test('recusa preserva o carrinho e o estado do pedido após recarga', async ({
  page,
}) => {
  await payment(page);
  await mock(page, 'checkout', { type: 'decline' });
  await page.getByRole('button', { name: 'Confirmar compra' }).click();
  await expect(
    page.getByText('Revise os valores e confirme novamente.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar compra' }).click();
  await expect(page.getByText(/Pagamento recusado/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Pagamento recusado/)).toBeVisible();
  await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
  await expect(page.getByLabel(/Quantidade de/)).toHaveText('1');
});

test('capturas responsivas de carrinho e pagamento', async ({
  page,
  isMobile,
}, info) => {
  test.skip(isMobile, 'Capturas já cobrem os viewports mobile');
  await payment(page);
  for (const route of ['pagamento', 'carrinho']) {
    if (route === 'carrinho')
      await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
    for (const width of [390, 414, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.locator('.purchase-page')).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      const name = route + '-' + width + '.png';
      const path = info.outputPath(name);
      await page.screenshot({ path, fullPage: true, animations: 'disabled' });
      await info.attach(name, { path, contentType: 'image/png' });
    }
  }
});

test('navegação mobile usa dropdown da conta e dock acompanha a rota', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Navegação exclusivamente mobile');
  await page.goto('/perfil');
  await signIn(page);
  const select = page.getByRole('combobox', { name: 'Gerenciamento da conta' });
  const dock = page.getByRole('navigation', { name: 'Navegação móvel' });
  for (const route of ['/carteiras', '/favoritos', '/perfil']) {
    await select.selectOption(route);
    await expect(page).toHaveURL(new RegExp(route + '$'));
    await expect(select).toHaveValue(route);
  }
  await expect(dock.getByRole('link', { name: 'Início' })).not.toHaveAttribute(
    'aria-current',
    'page',
  );
  await dock.getByRole('link', { name: 'Início' }).click();
  await expect(dock.getByRole('link', { name: 'Início' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});
