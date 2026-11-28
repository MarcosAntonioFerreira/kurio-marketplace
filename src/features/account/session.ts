import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { useEffect } from 'react';
import type { Session } from '@/contracts/account';
import { getSession } from './account-api';

export const sessionKey = ['session'] as const;
export const privateKey = ['private'] as const;
const privateRequests = new Map<string, Set<AbortController>>();

export function trackPrivateRequest(
  owner: Session,
  controller: AbortController,
) {
  const requests = privateRequests.get(owner.id) ?? new Set<AbortController>();
  requests.add(controller);
  privateRequests.set(owner.id, requests);
  return () => {
    requests.delete(controller);
    if (!requests.size && privateRequests.get(owner.id) === requests)
      privateRequests.delete(owner.id);
  };
}

export function isCurrentSession(client: QueryClient, owner: Session) {
  return (
    client.getQueryData<Session | null>(sessionKey)?.id === owner.id &&
    owner.expiresAt > Date.now()
  );
}

function clearPrivate(client: QueryClient, owner: Session) {
  privateRequests.get(owner.id)?.forEach((request) => request.abort());
  privateRequests.delete(owner.id);
  void client.cancelQueries({ queryKey: privateKey });
  client.removeQueries({ queryKey: privateKey });
  const mutations = client.getMutationCache();
  for (const mutation of mutations.findAll({ mutationKey: privateKey }))
    mutations.remove(mutation);
}

export function replaceSession(
  client: QueryClient,
  next: Session | null,
  expected?: Session,
) {
  const previous = client.getQueryData<Session | null>(sessionKey);
  if (expected && previous?.id !== expected.id) return;
  void client.cancelQueries({ queryKey: sessionKey });
  if (previous && previous.id !== next?.id) clearPrivate(client, previous);
  client.setQueryData(sessionKey, next);
}

export function useSession() {
  return useQuery({
    queryKey: sessionKey,
    queryFn: ({ signal }) => getSession(signal),
    staleTime: Infinity,
  });
}

export function SessionLifecycle() {
  const client = useQueryClient();
  const { data: owner } = useSession();
  useEffect(() => {
    if (!owner) return;
    const timer = window.setTimeout(
      () => replaceSession(client, null, owner),
      Math.max(0, owner.expiresAt - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [client, owner]);
  return null;
}
