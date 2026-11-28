import { expect, test } from '@playwright/test';

test('intercepta REST e recebe um evento Socket.IO em acesso direto e refresh', async ({
  page,
}) => {
  const responsePromise = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/foundation/status',
  );
  await page.goto('/fundacao');
  const response = await responsePromise;
  expect(response.fromServiceWorker()).toBe(true);
  expect(response.ok()).toBe(true);

  await expect(
    page.getByRole('status').filter({ hasText: 'REST: Resposta interceptada' }),
  ).toBeVisible();
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Socket.IO: Evento recebido pelo protocolo' }),
  ).toBeVisible();

  await page.getByLabel('Parcela decimal').fill('0.2');
  await page.getByRole('button', { name: 'Somar' }).click();
  await expect(page.getByText('Soma: 0.3')).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Validação da fundação' }),
  ).toBeVisible();
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Socket.IO: Evento recebido pelo protocolo' }),
  ).toBeVisible();
});
