import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Session } from '@/contracts/account';
import { useNotification } from '@/components/ui/notification';
import { accountMessage, unauthorized } from './account-api';
import {
  isCurrentSession,
  privateKey,
  replaceSession,
  trackPrivateRequest,
} from './session';

export const collectorKey = (owner: Session, resource: 'profile' | 'wallets') =>
  [...privateKey, owner.user.id, owner.id, resource] as const;

export function useCollectorQuery<T>(
  owner: Session,
  resource: 'profile' | 'wallets',
  read: (owner: Session, signal: AbortSignal) => Promise<T>,
) {
  const client = useQueryClient();
  return useQuery({
    queryKey: collectorKey(owner, resource),
    queryFn: async ({ signal }) => {
      try {
        return await read(owner, signal);
      } catch (error) {
        if (unauthorized(error)) replaceSession(client, null, owner);
        throw error;
      }
    },
  });
}

export function useCollectorMutation<Input, Result>(
  owner: Session,
  resource: string,
  write: (input: Input, signal: AbortSignal) => Promise<Result>,
  success: string,
  reconcile?: (result: Result) => void,
) {
  const client = useQueryClient();
  const notify = useNotification();
  return useMutation({
    mutationKey: [...privateKey, owner.user.id, owner.id, resource],
    mutationFn: async (input: Input) => {
      if (!isCurrentSession(client, owner))
        throw new Error('Sessão encerrada.');
      const controller = new AbortController();
      const release = trackPrivateRequest(owner, controller);
      try {
        return await write(input, controller.signal);
      } finally {
        release();
      }
    },
    onSuccess: (result) => {
      if (!isCurrentSession(client, owner)) return;
      reconcile?.(result);
      notify({ title: success, message: 'Alterações confirmadas.' });
    },
    onError: (error) => {
      if (!isCurrentSession(client, owner)) return;
      if (unauthorized(error)) replaceSession(client, null, owner);
      else
        notify({
          title: 'Não foi possível salvar',
          message: accountMessage(error, 'Tente novamente.'),
        });
    },
  });
}
