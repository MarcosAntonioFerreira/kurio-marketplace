import type { RegistrationInput, Session } from '@/contracts/account';

import {
  walletAddressKey,
  type Profile,
  type ProfileInput,
  type Wallet,
  type WalletInput,
} from '@/contracts/collector';

const legacyKey = 'kurio.account.v1';
const stateKey = 'kurio.account.v2';
const sessionKey = 'kurio.session.v1';
const lifetime = 30 * 60 * 1000;
type User = Session['user'];
type Account = User & {
  salt: string;
  verifier: string;
  username?: string;
  ens?: string;
  walletNickname?: string;
};
type State = {
  accounts: Account[];
  favorites: Record<string, string[]>;
  wallets?: Record<string, Wallet[]>;
};
let simulatedFailure: 'add' | 'remove' | undefined;
let nextReadDelay = 0;
let generation = 0;

async function verifier(password: string, salt: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bytes = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: encoder.encode(salt),
      iterations: 100000,
    },
    key,
    256,
  );
  return Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

async function initialState(): Promise<State> {
  const accounts = await Promise.all(
    [
      { id: 'demo-ana', name: 'Ana', email: 'ana@example.test' },
      { id: 'demo-caio', name: 'Caio', email: 'caio@example.test' },
    ].map(async (user) => {
      const salt = crypto.randomUUID();
      return {
        ...user,
        salt,
        verifier: await verifier('KurioDemo2026!', salt),
      };
    }),
  );
  return { accounts, favorites: { 'demo-ana': [], 'demo-caio': ['009'] } };
}

function read<T>(key: string, storage = sessionStorage): T | null {
  try {
    return JSON.parse(storage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}
let initializing: Promise<State> | undefined;
function database() {
  const saved = read<State>(stateKey, localStorage);
  if (saved) return Promise.resolve(saved);
  const legacy = read<State>(legacyKey);
  if (legacy) {
    save(legacy);
    sessionStorage.removeItem(legacyKey);
    return Promise.resolve(legacy);
  }
  initializing ??= initialState();
  return initializing;
}

function save(data: State) {
  localStorage.setItem(stateKey, JSON.stringify(data));
}

export function currentSession(): Session | null {
  const value = read<Session>(sessionKey);
  if (value && value.expiresAt > Date.now()) return value;
  sessionStorage.removeItem(sessionKey);
  return null;
}

export function authorizedSession(request: Request) {
  const value = currentSession();
  return value?.id === request.headers.get('X-Kurio-Session') ? value : null;
}

export function endSession() {
  generation++;
  sessionStorage.removeItem(sessionKey);
}

function beginSession({ id, name, email, avatar }: User): Session {
  const value = {
    id: crypto.randomUUID(),
    expiresAt: Date.now() + lifetime,
    user: { id, name, email, avatar },
  };
  sessionStorage.setItem(sessionKey, JSON.stringify(value));
  return value;
}

export async function login(email: string, password: string) {
  const attempt = ++generation;
  const data = await database();
  const user = data.accounts.find((item) => item.email === email);
  if (
    !user ||
    user.verifier !== (await verifier(password, user.salt)) ||
    attempt !== generation
  )
    return null;
  const latest = await database();
  const verified = latest.accounts.find(
    (item) => item.id === user.id && item.verifier === user.verifier,
  );
  if (!verified || attempt !== generation) return null;
  if (!read<State>(stateKey, localStorage)) save(latest);
  return beginSession(verified);
}

export async function register({ email, name, password }: RegistrationInput) {
  const attempt = ++generation;

  const salt = crypto.randomUUID();
  const hash = await verifier(password, salt);
  const data = await database();
  if (
    attempt !== generation ||
    data.accounts.some((item) => item.email === email)
  )
    return null;
  const user = { id: crypto.randomUUID(), name, email, salt, verifier: hash };
  data.accounts.push(user);
  save(data);
  return beginSession(user);
}

export async function readFavorites(userId: string) {
  return [...((await database()).favorites[userId] ?? [])];
}

export async function saveFavorite(
  request: Request,
  owner: Session,
  id: string,
  favorite: boolean,
) {
  const data = await database();
  if (authorizedSession(request)?.id !== owner.id) return false;
  const ids = new Set(data.favorites[owner.user.id] ?? []);
  if (favorite) ids.add(id);
  else ids.delete(id);
  data.favorites[owner.user.id] = [...ids];
  save(data);
  return true;
}

export function configureAccountScenario(type: AccountScenario) {
  if (type === 'expire' || type === 'reset') endSession();
  if (type === 'reset') {
    localStorage.removeItem(stateKey);
    initializing = undefined;
    simulatedFailure = undefined;
    nextReadDelay = 0;
    sessionStorage.removeItem(legacyKey);
  }
  if (type === 'fail-add' || type === 'fail-remove') {
    simulatedFailure = type === 'fail-add' ? 'add' : 'remove';
  }
  if (type === 'delay-read') nextReadDelay = 1400;
}

export function consumeFavoriteFailure(favorite: boolean) {
  if (simulatedFailure !== (favorite ? 'add' : 'remove')) return false;
  simulatedFailure = undefined;
  return true;
}

export function consumeReadDelay() {
  const value = nextReadDelay;
  nextReadDelay = 0;
  return value;
}

export type AccountScenario =
  | 'expire'
  | 'reset'
  | 'fail-add'
  | 'fail-remove'
  | 'delay-read'
  | 'fail-private';
let failPrivate = false;
export function setPrivateFailure(enabled: boolean) {
  failPrivate = enabled;
}
export function consumePrivateFailure() {
  const failed = failPrivate;
  failPrivate = false;
  return failed;
}

function asProfile(user: Account): Profile {
  return {
    id: user.id,
    name: user.name,
    username: user.username ?? user.email.split('@')[0],
    email: user.email,
    ens: user.ens ?? '',
    walletNickname: user.walletNickname ?? '',
    avatar: user.avatar ?? null,
  };
}

export async function getProfile(owner: Session) {
  const user = (await database()).accounts.find(
    ({ id }) => id === owner.user.id,
  );
  return user ? asProfile(user) : null;
}

export async function saveProfile(
  request: Request,
  owner: Session,
  input: ProfileInput,
) {
  const data = await database();
  if (authorizedSession(request)?.id !== owner.id)
    return { status: 401 } as const;
  const user = data.accounts.find(({ id }) => id === owner.user.id);
  if (!user) return { status: 401 } as const;
  if (
    data.accounts.some(
      (item) => item.id !== user.id && item.email === input.email,
    )
  )
    return { status: 409 } as const;
  Object.assign(user, input);
  save(data);
  const session = {
    ...owner,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
    },
  };
  sessionStorage.setItem(sessionKey, JSON.stringify(session));
  return { status: 200, profile: asProfile(user) } as const;
}

export async function changePassword(
  request: Request,
  owner: Session,
  current: string,
  next: string,
) {
  const original = (await database()).accounts.find(
    ({ id }) => id === owner.user.id,
  );
  if (!original) return 401;
  if (original.verifier !== (await verifier(current, original.salt)))
    return 400;
  const salt = crypto.randomUUID();
  const hash = await verifier(next, salt);
  const data = await database();
  const target = data.accounts.find(({ id }) => id === owner.user.id);
  if (!target || authorizedSession(request)?.id !== owner.id) return 401;
  if (target.verifier !== original.verifier) return 409;
  Object.assign(target, { salt, verifier: hash });
  save(data);
  return 204;
}

export async function getWallets(owner: Session) {
  return (await database()).wallets?.[owner.user.id] ?? [];
}

export async function writeWallet(
  request: Request,
  owner: Session,
  id: string | undefined,
  input?: WalletInput,
) {
  const data = await database();
  if (authorizedSession(request)?.id !== owner.id)
    return { status: 401 } as const;
  data.wallets ??= {};
  const wallets = data.wallets[owner.user.id] ?? [];
  if (id && !wallets.some((item) => item.id === id))
    return { status: 404 } as const;
  if (!input) {
    data.wallets[owner.user.id] = wallets.filter((item) => item.id !== id);
    save(data);
    return { status: 204 } as const;
  }
  if (
    wallets.some(
      (item) =>
        item.id !== id &&
        (item.role === input.role ||
          (item.network === input.network &&
            walletAddressKey(item) === walletAddressKey(input))),
    )
  )
    return { status: 409 } as const;
  const wallet = { id: id ?? crypto.randomUUID(), ...input };
  data.wallets[owner.user.id] = id
    ? wallets.map((item) => (item.id === id ? wallet : item))
    : [...wallets, wallet];
  save(data);
  return { status: id ? 200 : 201, wallet } as const;
}
