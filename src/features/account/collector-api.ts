import {
  profileResponse,
  walletResponse,
  walletsResponse,
  type ProfileInput,
  type WalletInput,
} from '@/contracts/collector';
import type { Session } from '@/contracts/account';
import { httpClient } from '@/lib/http';

const config = (owner: Session, signal: AbortSignal) => ({
  signal,
  headers: { 'X-Kurio-Session': owner.id },
});
export async function fetchProfile(owner: Session, signal: AbortSignal) {
  return profileResponse.parse(
    (await httpClient.get('/profile', config(owner, signal))).data,
  );
}
export async function updateProfile(
  owner: Session,
  input: ProfileInput,
  signal: AbortSignal,
) {
  return profileResponse.parse(
    (await httpClient.patch('/profile', input, config(owner, signal))).data,
  );
}
export async function updatePassword(
  owner: Session,
  input: { currentPassword: string; password: string },
  signal: AbortSignal,
) {
  await httpClient.patch('/profile/password', input, config(owner, signal));
}
export async function fetchWallets(owner: Session, signal: AbortSignal) {
  return walletsResponse.parse(
    (await httpClient.get('/wallets', config(owner, signal))).data,
  );
}
export async function saveWallet(
  owner: Session,
  id: string | undefined,
  input: WalletInput,
  signal: AbortSignal,
) {
  const { data } = await httpClient.request({
    ...config(owner, signal),
    url: id ? `/wallets/${id}` : '/wallets',
    method: id ? 'PATCH' : 'POST',
    data: input,
  });
  return walletResponse.parse(data);
}
export async function removeWallet(
  owner: Session,
  id: string,
  signal: AbortSignal,
) {
  await httpClient.delete(`/wallets/${id}`, config(owner, signal));
}
