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

async function cart(page: Page, nft = '042') {
  await page.goto('/nfts/' + nft);
  await page.getByRole('button', { name: 'Comprar NFT' }).click();
  await expect(
    page.getByRole('heading', { name: 'Carrinho de NFTs' }),
  ).toBeVisible();
}
async function signIn(page: Page, email = 'ana@example.test') {
  await page.getByLabel('E-mail', { exact: true }).fill(email);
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
          profileName: session.user.name,
          email: session.user.email,
          network: 'ethereum',
          provider: 'WalletConnect',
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
async function payment(page: Page, email?: string, nft?: string) {
  await cart(page, nft);
  await page.getByRole('link', { name: 'Continuar para pagamento' }).click();
  await signIn(page, email);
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
  await expect(
    page.getByRole('radio', { name: 'WalletConnect' }),
  ).toBeChecked();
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
  await expect(page.getByText(/^KURIO-/)).toBeVisible();
  await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
  await expect(page.getByText('Seu carrinho está vazio.')).toBeVisible();
});

test('atualização via socket impede finalizar item esgotado', async ({
  page,
}) => {
  await payment(page);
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
  await expect(page.getByText(/Pagamento recusado/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Pagamento recusado/)).toBeVisible();
  await page.goto('/carteiras');
  await expect(page.getByText('Saldo simulado: 100 ETH')).toBeVisible();
  await page.goBack();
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

test('cupom Genesis e reconexao recuperam o pedido e preservam o recibo', async ({
  page,
}) => {
  test.setTimeout(45000);
  await payment(page);
  await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
  const coupon = page.getByRole('textbox', { name: 'Cupom' });
  for (const [code, message] of [
    ['EXPIRED10', 'Cupom expirado'],
    ['INVALIDO', 'Cupom inválido'],
  ]) {
    await coupon.fill(code);
    await page.getByRole('button', { name: 'Aplicar' }).click();
    await expect(page.getByRole('alert')).toContainText(message);
  }
  await coupon.fill('GENESIS20');
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.getByText('Cupom GENESIS20 aplicado.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Cupom GENESIS20 aplicado.')).toBeVisible();
  await page.getByRole('link', { name: 'Continuar para pagamento' }).click();
  await page.getByRole('radio', { name: /Minha carteira/ }).check();
  await mock(page, 'checkout', { type: 'slow' });
  const confirm = page.getByRole('button', { name: 'Confirmar compra' });
  await confirm.click();
  await expect(page.getByText('Pedido em processamento…')).toBeVisible();
  const url = page.url();
  await mock(page, 'catalog', { type: 'disconnect' });
  await expect(
    page.getByRole('heading', { name: 'Compra confirmada!' }),
  ).toBeVisible({ timeout: 15000 });
  await mock(page, 'checkout', { type: 'duplicate' });
  await mock(page, 'checkout', { type: 'old' });
  await expect(
    page.getByRole('heading', { name: 'Compra confirmada!' }),
  ).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(url);
  await expect(page.getByText('0.238 ETH')).toBeVisible();
  await mock(page, 'catalog', {
    type: 'update',
    id: '042',
    price: '3',
    quantity: 4,
  });
  await page.reload();
  await expect(page.getByText('0.238 ETH')).toBeVisible();
});

test('baselines de carrinho e pagamento', async ({ page }) => {
  await payment(page);
  await expect(
    page.getByRole('button', { name: 'Confirmar compra' }),
  ).toBeEnabled();
  await expect(page).toHaveScreenshot('pagamento.png', {
    animations: 'disabled',
  });
  await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
  await expect(
    page.getByRole('link', { name: 'Continuar para pagamento' }),
  ).toBeVisible();
  await expect(page).toHaveScreenshot('carrinho.png', {
    animations: 'disabled',
  });
});

test('API isola carrinhos e pedidos e recupera a mesma chave de idempotencia', async ({
  page,
  context,
}) => {
  await payment(page);
  const order = await page.evaluate(async () => {
    const owner = await (await fetch('/api/session')).json();
    const headers = {
      'X-Kurio-Session': owner.id,
      'Content-Type': 'application/json',
    };
    const [cart, wallets] = await Promise.all(
      ['/api/cart', '/api/wallets'].map(async (url) =>
        (await fetch(url, { headers })).json(),
      ),
    );
    const input = {
      revision: cart.revision,
      walletId: wallets[0].id,
      provider: 'WalletConnect',
    };
    const submit = async (payload: typeof input) => {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { ...headers, 'Idempotency-Key': 'e2e-same-attempt' },
        body: JSON.stringify(payload),
      });
      return { status: response.status, payload: await response.json() };
    };
    const [first, retry] = await Promise.all([submit(input), submit(input)]);
    const wrong = await submit({ ...input, provider: 'MetaMask' });
    return {
      id: first.payload.id,
      retry: retry.payload.id,
      statuses: [first.status, retry.status].sort(),
      conflict: wrong.status,
    };
  });
  expect(order.id).toBeTruthy();
  expect(order.retry).toBe(order.id);
  expect(order.statuses).toEqual([200, 201]);
  expect(order.conflict).toBe(409);
  const other = await context.newPage();
  try {
    await other.goto('/nfts/042');
    await expect(
      other.getByRole('heading', { name: 'Emerald Ape #042' }),
    ).toBeVisible();
    const result = await other.evaluate(async (id) => {
      const login = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'caio@example.test',
          password: 'KurioDemo2026!',
        }),
      });
      if (!login.ok) throw new Error('Falha na conta de teste');
      const owner = await (await fetch('/api/session')).json();
      const headers = { 'X-Kurio-Session': owner.id };
      const cart = await (await fetch('/api/cart', { headers })).json();
      return {
        lines: cart.lines.length,
        status: (await fetch('/api/orders/' + id, { headers })).status,
      };
    }, order.id);
    expect(result).toEqual({ lines: 0, status: 404 });
  } finally {
    await other.close();
  }
});

test('compra nominal da Home exige cotacao atual e preserva item adicionado durante a pendencia', async ({
  page,
  isMobile,
}, info) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Emerald Ape #042' }).click();
  await page.getByRole('button', { name: 'Comprar NFT' }).click();
  await page.getByRole('link', { name: 'Continuar para pagamento' }).click();
  await signIn(page);
  await expect(
    page.getByRole('heading', { name: 'Pagamento com carteira' }),
  ).toBeVisible();
  await savedWallet(page);
  await page.reload();
  const wallet = page.getByRole('radio', { name: /Minha carteira/ });
  const confirm = page.getByRole('button', { name: 'Confirmar compra' });
  await wallet.check();
  await expect(wallet).toBeChecked();
  await page.getByRole('button', { name: 'Desconectar carteira' }).click();
  await expect(confirm).toBeDisabled();
  const disconnected = page.getByText(/Carteira desconectada\./);
  await expect(disconnected).toBeVisible();
  await wallet.focus();
  await page.keyboard.press('Space');
  await expect(wallet).toBeChecked();
  await expect(disconnected).toHaveCount(0);
  await mock(page, 'catalog', {
    type: 'update',
    id: '042',
    price: '1.50',
    quantity: 4,
  });
  await expect(page.getByText('1.505 ETH')).toBeVisible();
  await confirm.click();
  await expect(
    page.getByText(/Revise os valores e confirme novamente/),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/pagamento$/);
  await mock(page, 'checkout', { type: 'slow' });
  let submissions = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/api/orders'))
      submissions++;
  });
  await confirm.evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await expect(page.getByText('Pedido em processamento…')).toBeVisible();
  const added = await page.evaluate(async () => {
    const owner = await (await fetch('/api/session')).json();
    const nft = await (await fetch('/api/nfts/009')).json();
    return (
      await fetch('/api/cart/items', {
        method: 'PUT',
        headers: {
          'X-Kurio-Session': owner.id,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nftId: '009',
          editionId: nft.defaultEditionId,
          quantity: 1,
        }),
      })
    ).status;
  });
  expect(added).toBe(200);
  await expect(
    page.getByRole('heading', { name: 'Compra confirmada!' }),
  ).toBeVisible();
  expect(submissions).toBe(1);
  await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
  await expect(
    page.getByRole('link', { name: 'Sage Nomad #009' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Emerald Ape #042' }),
  ).toHaveCount(0);
  if (!isMobile) {
    await page.goBack();
    await expect(
      page.getByRole('heading', { name: 'Compra confirmada!' }),
    ).toBeVisible();
    for (const width of [390, 414, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await info.attach('confirmacao-' + width, {
        body: await page.screenshot({ animations: 'disabled' }),
        contentType: 'image/png',
      });
    }
  }
});

test('login mescla carrinho preenchido uma vez e reset restaura o ambiente', async ({
  page,
}) => {
  await cart(page);
  await page.getByRole('link', { name: 'Continuar para pagamento' }).click();
  await signIn(page);
  await expect(
    page.getByRole('heading', { name: 'Pagamento com carteira' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
  await expect(page.getByLabel(/Quantidade de/)).toHaveText('1');
  await page.evaluate(async () => {
    const owner = await (await fetch('/api/session')).json();
    await fetch('/api/session', {
      method: 'DELETE',
      headers: { 'X-Kurio-Session': owner.id },
    });
  });
  await cart(page);
  await page.getByRole('link', { name: 'Continuar para pagamento' }).click();
  await signIn(page);
  await expect(
    page.getByRole('heading', { name: 'Pagamento com carteira' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
  await expect(page.getByLabel(/Quantidade de/)).toHaveText('2');
  await page.reload();
  await expect(page.getByLabel(/Quantidade de/)).toHaveText('2');
  await mock(page, 'catalog', {
    type: 'update',
    id: '042',
    price: '1.50',
    quantity: 3,
  });
  await expect(page.getByText('3.005 ETH')).toBeVisible();
  await page.evaluate(() =>
    sessionStorage.setItem('kurio.order.attempt.demo', 'pending'),
  );
  for (const resource of ['checkout', 'catalog', 'account'])
    await mock(page, resource, { type: 'reset' });
  await page.reload();
  await expect(page.getByText('Seu carrinho está vazio.')).toBeVisible();
  const result = await page.evaluate(async () => {
    const nft = await (await fetch('/api/nfts/042')).json();
    return {
      session: await (await fetch('/api/session')).json(),
      price: nft.displayPriceEth,
      attempt: sessionStorage.getItem('kurio.order.attempt.demo'),
    };
  });
  expect(result).toEqual({ session: null, price: '1.19', attempt: null });
});

test('falha de conexao simulada preserva carrinho e permite retomar a confirmacao', async ({
  page,
}) => {
  await payment(page);
  await mock(page, 'checkout', { type: 'offline' });
  const confirm = page.getByRole('button', { name: 'Confirmar compra' });
  await confirm.click();
  await expect(page.getByRole('alert')).toContainText(
    'A conexão com a carteira está indisponível.',
  );
  await expect(page).toHaveURL(/\/pagamento$/);
  await mock(page, 'checkout', { type: 'success' });
  await page.getByRole('button', { name: 'Retomar pedido' }).click();
  await expect(
    page.getByRole('heading', { name: 'Compra confirmada!' }),
  ).toBeVisible();
});

test('Socket.IO descarta evento de pedido da sessao anterior apos logout', async ({
  page,
}) => {
  test.setTimeout(50000);
  async function confirmPurchase() {
    const button = page.getByRole('button', { name: 'Confirmar compra' });
    const creation = page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/orders') &&
        response.request().method() === 'POST',
    );
    await button.click();
    const response = await creation;
    expect(response.status()).toBe(201);
    expect(response.request().postDataJSON().provider).toBe('WalletConnect');
    expect(
      await response.request().headerValue('Idempotency-Key'),
    ).toBeTruthy();
    await expect(
      page.getByRole('heading', { name: 'Compra confirmada!' }),
    ).toBeVisible();
    return new URL(page.url()).pathname;
  }

  await payment(page);
  await expect(page.getByText('1.195 ETH', { exact: true })).toBeVisible();
  const previousOrder = await confirmPurchase();
  const previousTransaction = await page.getByText(/^KURIO-/).innerText();
  await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
  await page.getByRole('button', { name: 'Logado: Ana' }).click();
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  const dialog = page.getByRole('dialog', {
    name: 'Deseja sair da sua conta?',
  });
  await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(
    page.getByRole('button', { name: 'Entrar', exact: true }),
  ).toBeFocused();

  await payment(page, 'caio@example.test', '009');
  const currentOrder = await confirmPurchase();
  expect(currentOrder).not.toBe(previousOrder);
  const privateReads: string[] = [];
  const capture = (request: import('@playwright/test').Request) => {
    const path = new URL(request.url()).pathname;
    if (path === '/api' + previousOrder) privateReads.push(path);
  };
  page.on('request', capture);
  await expect
    .poll(() =>
      page.evaluate(async (path) => {
        const response = await fetch('/api/mock/checkout/replay-order-event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId: 'previous-session',
            orderId: path.split('/').at(-1),
            version: 99,
          }),
        });
        return (await response.json()).delivered;
      }, previousOrder),
    )
    .toBe(1);
  await expect(
    page.getByRole('status').filter({ hasText: 'Seus NFTs agora' }),
  ).toBeAttached();
  await expect(page.getByText(/Sage Nomad #009/)).toBeVisible();
  await expect(page.getByText(previousTransaction)).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(currentOrder + '$'));
  expect(privateReads).toEqual([]);
  page.off('request', capture);

  await page.goto(previousOrder);
  await expect(page.getByRole('alert')).toContainText('Pedido não encontrado.');
  await expect(page.getByText(previousTransaction)).toHaveCount(0);
  await page.goto(currentOrder);
  await expect(page.getByText(/Sage Nomad #009/)).toBeVisible();
});

test('saldos nativos, transações e coleção persistem sem débito duplicado', async ({
  page,
  context,
}) => {
  await page.goto('/login');
  await signIn(page);
  await expect(page.getByRole('button', { name: 'Logado: Ana' })).toBeVisible();
  const result = await page.evaluate(async () => {
    const owner = await (await fetch('/api/session')).json();
    const headers = {
      'Content-Type': 'application/json',
      'X-Kurio-Session': owner.id,
    };
    const request = async (
      path: string,
      method = 'GET',
      body?: object,
      key?: string,
    ) => {
      const response = await fetch('/api/' + path, {
        method,
        headers: { ...headers, ...(key ? { 'Idempotency-Key': key } : {}) },
        body: body && JSON.stringify(body),
      });
      return { status: response.status, data: await response.json() };
    };
    const completed = [];
    for (const [network, address, id, currency] of [
      ['ethereum', '0x1234567890123456789012345678901234567890', '042', 'ETH'],
      ['polygon', '0x0987654321098765432109876543210987654321', '408', 'POL'],
      ['solana', '11111111111111111111111111111111', '414', 'SOL'],
    ]) {
      const existing = (await request('wallets')).data;
      if (existing.length)
        await fetch('/api/wallets/' + existing[0].id, {
          method: 'DELETE',
          headers,
        });
      const provider = network === 'solana' ? 'Phantom' : 'WalletConnect';
      const wallet = (
        await request('wallets', 'POST', {
          name: 'Principal',
          nickname: 'Demo ' + currency,
          profileName: 'Ana',
          email: 'ana@example.test',
          address,
          network,
          provider,
          role: 'primary',
          ens: '',
          alternate: '',
          referral: '',
        })
      ).data;
      const nft = (await request('nfts/' + id)).data;
      const item = { nftId: id, editionId: nft.defaultEditionId, quantity: 1 };
      for (const attempt of network === 'ethereum' ? [1, 2] : [1]) {
        const quote = (await request('cart/items', 'PUT', item)).data;
        const input = {
          revision: quote.revision,
          walletId: wallet.id,
          provider,
        };
        const key = network + '-' + attempt;
        const purchase = await request('orders', 'POST', input, key);
        let order = purchase.data;
        if (purchase.status === 201) {
          for (let poll = 0; poll < 20 && order.status === 'pending'; poll++) {
            await new Promise((resolve) => setTimeout(resolve, 100));
            order = (await request('orders/' + order.id)).data;
          }
        }
        const replay = await request('orders', 'POST', input, key);
        completed.push({
          currency,
          initial: wallet.balance?.available,
          order: order.status,
          replay: replay.data.id === order.id,
          debit: order.quote?.payment?.total,
          available: (await request('wallets')).data[0]?.balance?.available,
        });
      }
    }
    return completed;
  });
  expect(result).toEqual([
    {
      currency: 'ETH',
      initial: '100',
      order: 'confirmed',
      replay: true,
      debit: '1.195',
      available: '98.805',
    },
    {
      currency: 'ETH',
      initial: '100',
      order: 'confirmed',
      replay: true,
      debit: '1.195',
      available: '97.61',
    },
    {
      currency: 'POL',
      initial: '500000',
      order: 'confirmed',
      replay: true,
      debit: '765',
      available: '499235',
    },
    {
      currency: 'SOL',
      initial: '10000',
      order: 'confirmed',
      replay: true,
      debit: '3.9375',
      available: '9996.0625',
    },
  ]);
  await page.goto('/meus-nfts');
  await expect(
    page.getByRole('heading', { name: /Emerald Ape/ }),
  ).toBeVisible();
  await expect(page.getByText('Edição 1/50 · 2 em posse')).toBeVisible();
  await page.goto('/transacoes');
  await expect(page.getByRole('link', { name: 'Ver recibo' })).toHaveCount(4);
  await page.getByRole('link', { name: 'Ver recibo' }).first().click();
  await expect(page.getByText('3.9375 SOL', { exact: true })).toHaveCount(2);
  const other = await context.newPage();
  try {
    await other.goto('/meus-nfts');
    await signIn(other, 'caio@example.test');
    await expect(other.getByText('Sua coleção começa aqui')).toBeVisible();
    await other.goto('/transacoes');
    await expect(
      other.getByText('Você ainda não tem transações.'),
    ).toBeVisible();
    await expect(other.getByRole('link', { name: 'Ver recibo' })).toHaveCount(
      0,
    );
  } finally {
    await other.close();
  }
});

test('Criadores e Aprenda estão acessíveis a partir do marketplace', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  await page
    .getByRole('link', {
      name: isMobile ? 'Estúdio do criador' : 'Criadores',
      exact: true,
    })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Criadores da Kurio Apes' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Explorar marketplace' }).click();
  await page
    .getByRole('link', {
      name: isMobile ? 'Como comprar NFTs' : 'Aprenda',
      exact: true,
    })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Aprenda a colecionar no Kurio' }),
  ).toBeVisible();
});

test('API rejeita saldo insuficiente e mantém o carrinho', async ({ page }) => {
  await payment(page);
  await mock(page, 'catalog', {
    type: 'update',
    id: '042',
    price: '200',
    quantity: 2,
  });
  await expect(page.getByText('200.005 ETH', { exact: true })).toBeVisible();
  const confirm = page.getByRole('button', { name: 'Confirmar compra' });
  await confirm.click();
  await expect(
    page.getByText(/Revise os valores e confirme novamente/),
  ).toBeVisible();
  const attempt = page.waitForResponse(
    (response) =>
      response.url().endsWith('/api/orders') &&
      response.request().method() === 'POST',
  );
  await confirm.click();
  const response = await attempt;
  expect(response.status()).toBe(422);
  expect((await response.json()).code).toBe('INSUFFICIENT_FUNDS');
  await expect(page.getByRole('alert')).toContainText(
    'Saldo simulado insuficiente',
  );
  await expect(page.getByText('Saldo simulado: 100 ETH')).toBeVisible();
  await page.getByRole('link', { name: 'Voltar ao carrinho' }).click();
  await expect(
    page.getByRole('link', { name: 'Emerald Ape #042' }),
  ).toBeVisible();
});
