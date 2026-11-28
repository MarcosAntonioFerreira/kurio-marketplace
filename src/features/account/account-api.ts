import { isAxiosError } from 'axios';
import {
  accountError,
  favoriteResponse,
  favoritesResponse,
  session,
  type LoginInput,
  type RegistrationInput,
  type Session,
} from '@/contracts/account';
import { httpClient } from '@/lib/http';

export const unauthorized = (error: unknown) =>
  isAxiosError(error) && error.response?.status === 401;
export function accountMessage(error: unknown, fallback: string) {
  const parsed = accountError.safeParse(
    isAxiosError(error) ? error.response?.data : undefined,
  );
  return parsed.success ? parsed.data.message : fallback;
}

const headers = (owner: Session) => ({ 'X-Kurio-Session': owner.id });

export async function getSession(signal: AbortSignal) {
  const { data } = await httpClient.get<unknown>('/session', { signal });
  return session.nullable().parse(data);
}

export async function authenticate(
  mode: 'login' | 'register',
  input: LoginInput | RegistrationInput,
) {
  const { data } = await httpClient.post<unknown>(`/auth/${mode}`, input);
  return session.parse(data);
}

export async function endSession(owner: Session) {
  await httpClient.delete('/session', { headers: headers(owner) });
}

export async function getFavorites(owner: Session, signal: AbortSignal) {
  const { data } = await httpClient.get<unknown>('/favorites', {
    headers: headers(owner),
    signal,
  });
  return favoritesResponse.parse(data).ids;
}

export async function writeFavorite(
  owner: Session,
  id: string,
  favorite: boolean,
  signal?: AbortSignal,
) {
  const { data } = await httpClient.request<unknown>({
    method: favorite ? 'PUT' : 'DELETE',
    url: `/favorites/${encodeURIComponent(id)}`,
    headers: headers(owner),
    signal,
  });
  return favoriteResponse.parse(data);
}
