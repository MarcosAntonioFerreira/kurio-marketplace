import { delay, http, HttpResponse } from 'msw';
import { z } from 'zod';
import { loginInput, registerInput } from '@/contracts/account';
import { getNft } from '../catalog/store';
import {
  authorizedSession,
  configureAccountScenario,
  consumeFavoriteFailure,
  consumeReadDelay,
  currentSession,
  endSession,
  login,
  readFavorites,
  register,
  saveFavorite,
  setPrivateFailure,
} from './store';

function error(status: number, code: string, message: string) {
  return HttpResponse.json({ code, message }, { status });
}
const unauthorized = () =>
  error(
    401,
    'SESSION_REQUIRED',
    'Sua sessão expirou ou você ainda não entrou.',
  );
const invalid = () =>
  error(400, 'INVALID_INPUT', 'Revise os campos do formulário.');

async function updateFavorite(request: Request, id: string, favorite: boolean) {
  const owner = authorizedSession(request);
  if (!owner) return unauthorized();
  if (!getNft(id)) return error(404, 'NFT_NOT_FOUND', 'NFT não encontrado.');
  const fail = consumeFavoriteFailure(favorite);
  await delay(fail ? 700 : 160);
  if (authorizedSession(request)?.id !== owner.id) return unauthorized();
  if (fail)
    return error(
      503,
      'FAVORITES_UNAVAILABLE',
      'Não foi possível atualizar os favoritos.',
    );
  if (!(await saveFavorite(request, owner, id, favorite)))
    return unauthorized();
  return HttpResponse.json({ id, favorite });
}

export const accountHandlers = [
  http.post('/api/auth/login', async ({ request }) => {
    const parsed = loginInput.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return invalid();
    const value = await login(parsed.data.email, parsed.data.password);
    return value
      ? HttpResponse.json(value)
      : error(401, 'INVALID_CREDENTIALS', 'E-mail ou senha incorretos.');
  }),
  http.post('/api/auth/register', async ({ request }) => {
    const parsed = registerInput.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) return invalid();
    const value = await register(parsed.data);
    return value
      ? HttpResponse.json(value, { status: 201 })
      : error(409, 'EMAIL_IN_USE', 'Já existe uma conta com este e-mail.');
  }),
  http.get('/api/session', () => HttpResponse.json(currentSession())),
  http.delete('/api/session', ({ request }) => {
    if (!authorizedSession(request)) return unauthorized();
    endSession();
    return new HttpResponse(null, { status: 204 });
  }),
  http.get('/api/favorites', async ({ request }) => {
    const owner = authorizedSession(request);
    if (!owner) return unauthorized();
    const ids = await readFavorites(owner.user.id);
    await delay(consumeReadDelay() || 100);
    return authorizedSession(request)?.id === owner.id
      ? HttpResponse.json({ ids })
      : unauthorized();
  }),
  http.put('/api/favorites/:nftId', ({ request, params }) =>
    updateFavorite(request, String(params.nftId), true),
  ),
  http.delete('/api/favorites/:nftId', ({ request, params }) =>
    updateFavorite(request, String(params.nftId), false),
  ),
  http.post('/api/mock/account', async ({ request }) => {
    const action = z
      .object({
        type: z.enum([
          'expire',
          'reset',
          'fail-add',
          'fail-remove',
          'delay-read',
          'fail-private',
        ]),
      })
      .safeParse(await request.json().catch(() => null));
    if (!action.success) return invalid();
    configureAccountScenario(action.data.type);
    if (action.data.type === 'fail-private' || action.data.type === 'reset')
      setPrivateFailure(action.data.type === 'fail-private');
    return new HttpResponse(null, { status: 204 });
  }),
];
