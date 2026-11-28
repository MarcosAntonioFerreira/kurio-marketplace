import type { RegistrationInput, Session } from '@/contracts/account';

const stateKey = 'kurio.account.v1';
const sessionKey = 'kurio.session.v1';
const lifetime = 30 * 60 * 1000;
type User = Session['user'];
type Account = User & { salt: string; verifier: string };
type State = { accounts: Account[]; favorites: Record<string, string[]> };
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

function read<T>(key: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}
let state = read<State>(stateKey);
let initializing: Promise<State> | undefined;
function database() {
  initializing ??= state ? Promise.resolve(state) : initialState();
  return initializing;
}

function save(database: State) {
  state = database;
  sessionStorage.setItem(stateKey, JSON.stringify(state));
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

function beginSession({ id, name, email }: User): Session {
  const value = {
    id: crypto.randomUUID(),
    expiresAt: Date.now() + lifetime,
    user: { id, name, email },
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
  save(data);
  return beginSession(user);
}

export async function register({ email, name, password }: RegistrationInput) {
  const attempt = ++generation;
  const data = await database();
  const salt = crypto.randomUUID();
  const hash = await verifier(password, salt);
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

export function configureAccountScenario(
  type: 'expire' | 'reset' | 'fail-add' | 'fail-remove' | 'delay-read',
) {
  if (type === 'expire' || type === 'reset') endSession();
  if (type === 'reset') {
    state = null;
    initializing = undefined;
    simulatedFailure = undefined;
    nextReadDelay = 0;
    sessionStorage.removeItem(stateKey);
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
