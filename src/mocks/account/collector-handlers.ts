import { balance } from '../checkout/store';
import { http, HttpResponse } from 'msw';
import {
  passwordInput,
  profileInput,
  walletInput,
} from '@/contracts/collector';
import {
  authorizedSession,
  changePassword,
  consumePrivateFailure,
  getProfile,
  getWallets,
  saveProfile,
  writeWallet,
} from './store';

const error = (status: number, code: string, message: string) =>
  HttpResponse.json({ code, message }, { status });
const missing = () => error(401, 'SESSION_REQUIRED', 'Sua sessão expirou.');
const temporary = () =>
  error(
    503,
    'PRIVATE_UNAVAILABLE',
    'Serviço temporariamente indisponível. Tente novamente.',
  );
const invalid = () =>
  error(400, 'INVALID_INPUT', 'Revise os campos do formulário.');

async function walletMutation(request: Request, id?: string) {
  const owner = authorizedSession(request);
  if (!owner) return missing();
  if (consumePrivateFailure()) return temporary();
  const parsed =
    request.method === 'DELETE'
      ? undefined
      : walletInput.safeParse(await request.json().catch(() => null));
  if (parsed && !parsed.success) return invalid();
  const result = await writeWallet(request, owner, id, parsed?.data);
  if (result.status === 401) return missing();
  if (result.status === 404)
    return error(404, 'WALLET_NOT_FOUND', 'Carteira não encontrada.');
  if (result.status === 409)
    return error(
      409,
      'WALLET_CONFLICT',
      'Já existe uma carteira com esta rede e endereço ou para esta posição.',
    );
  if (result.status === 204) return new HttpResponse(null, { status: 204 });
  return HttpResponse.json(
    { ...result.wallet, balance: balance(owner.user.id, result.wallet!) },
    { status: result.status },
  );
}

export const collectorHandlers = [
  http.get('/api/profile', async ({ request }) => {
    const owner = authorizedSession(request);
    if (!owner) return missing();
    if (consumePrivateFailure()) return temporary();
    const value = await getProfile(owner);
    return value && authorizedSession(request)?.id === owner.id
      ? HttpResponse.json(value)
      : missing();
  }),
  http.patch('/api/profile', async ({ request }) => {
    const owner = authorizedSession(request);
    if (!owner) return missing();
    if (consumePrivateFailure()) return temporary();
    const parsed = profileInput.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) return invalid();
    const result = await saveProfile(request, owner, parsed.data);
    if (result.status === 401) return missing();
    if (result.status === 409)
      return error(409, 'EMAIL_IN_USE', 'Já existe uma conta com este e-mail.');
    return HttpResponse.json(result.profile);
  }),
  http.patch('/api/profile/password', async ({ request }) => {
    const owner = authorizedSession(request);
    if (!owner) return missing();
    if (consumePrivateFailure()) return temporary();
    const parsed = passwordInput.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) return invalid();
    const result = await changePassword(
      request,
      owner,
      parsed.data.currentPassword,
      parsed.data.password,
    );
    if (result === 401) return missing();
    if (result === 400)
      return error(400, 'BAD_PASSWORD', 'A senha atual está incorreta.');
    if (result === 409)
      return error(
        409,
        'PASSWORD_CHANGED',
        'A senha já foi alterada em outra solicitação.',
      );
    return new HttpResponse(null, { status: 204 });
  }),
  http.get('/api/wallets', async ({ request }) => {
    const owner = authorizedSession(request);
    if (!owner) return missing();
    if (consumePrivateFailure()) return temporary();
    const result = await getWallets(owner);
    return authorizedSession(request)?.id === owner.id
      ? HttpResponse.json(
          result.map((wallet) => ({
            ...wallet,
            balance: balance(owner.user.id, wallet),
          })),
        )
      : missing();
  }),
  http.post('/api/wallets', ({ request }) => walletMutation(request)),
  http.patch('/api/wallets/:id', ({ request, params }) =>
    walletMutation(request, String(params.id)),
  ),
  http.delete('/api/wallets/:id', ({ request, params }) =>
    walletMutation(request, String(params.id)),
  ),
];
