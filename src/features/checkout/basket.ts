import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Session } from '@/contracts/account';
import { unauthorized } from '@/features/account/account-api';
import { replaceSession } from '@/features/account/session';
import { cartKey, fetchCart } from './api';

export function useCartQuery(owner: Session | null, ready: boolean) {
  const client = useQueryClient();
  return useQuery({
    queryKey: cartKey(owner),
    enabled: ready,
    queryFn: async ({ signal }) => {
      try {
        return await fetchCart(owner, signal);
      } catch (error) {
        if (owner && unauthorized(error)) replaceSession(client, null, owner);
        throw error;
      }
    },
  });
}
