import { z } from 'zod';
import { paymentCurrency } from './checkout';
import { registerInput } from './account';

const text = z.string().trim().min(1, 'Preencha este campo.').max(80);
const optionalText = z.string().trim().max(120);
const avatar = z
  .string()
  .max(360000, 'A imagem é muito grande.')
  .regex(
    /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/,
    'Selecione uma imagem PNG, JPEG ou WebP.',
  )
  .nullable();
export const profileInput = z.object({
  name: text,
  username: text,
  email: registerInput.shape.email,
  ens: optionalText,
  walletNickname: optionalText,
  avatar,
});
export const profileResponse = profileInput.extend({ id: z.string() });
export const passwordInput = z.object({
  currentPassword: z.string().min(1, 'Informe sua senha atual.').max(128),
  password: registerInput.shape.password,
});
export const passwordForm = passwordInput
  .extend({ confirmPassword: z.string() })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas precisam coincidir.',
  });

export const walletNetwork = z.enum(['ethereum', 'polygon', 'solana']);
export const walletRole = z.enum(['primary', 'secondary']);
const walletFields = z.object({
  name: text,
  nickname: text,
  network: walletNetwork,
  profileName: text,
  address: z.string().trim().min(1, 'Informe o endereço da carteira.').max(64),
  provider: z.enum(['MetaMask', 'WalletConnect', 'Coinbase', 'Phantom']),
  email: registerInput.shape.email,
  ens: optionalText,
  alternate: optionalText,
  referral: optionalText,
  role: walletRole,
});
const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function validAddress(network: z.infer<typeof walletNetwork>, value: string) {
  if (network !== 'solana') return /^0x[\da-fA-F]{40}$/.test(value);
  if (value.length < 32 || value.length > 44) return false;
  let number = 0n;
  for (const character of value) {
    const digit = alphabet.indexOf(character);
    if (digit < 0) return false;
    number = number * 58n + BigInt(digit);
  }
  const bytes = number === 0n ? 0 : Math.ceil(number.toString(16).length / 2);
  return bytes + (value.match(/^1+/)?.[0].length ?? 0) === 32;
}
function checkAddress(value: z.infer<typeof walletFields>) {
  return validAddress(value.network, value.address);
}
export const walletInput = walletFields.refine(checkAddress, {
  path: ['address'],
  message: 'Informe um endereço válido para a rede selecionada.',
});
export const walletResponse = walletFields
  .extend({
    id: z.string(),
    balance: z
      .object({ currency: paymentCurrency, available: z.string() })
      .optional(),
  })
  .refine(checkAddress);
export const walletsResponse = z.array(walletResponse);
export type Profile = z.infer<typeof profileResponse>;
export type ProfileInput = z.infer<typeof profileInput>;
export type Wallet = z.infer<typeof walletResponse>;
export type WalletInput = z.infer<typeof walletInput>;
export const walletAddressKey = (
  wallet: Pick<Wallet, 'network' | 'address'>,
) =>
  wallet.network === 'solana' ? wallet.address : wallet.address.toLowerCase();
