import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import type { CartItem, CartQuote } from '@/contracts/checkout';
import type { Session } from '@/contracts/account';
import { Button } from '@/components/ui/button';
import { accountMessage, unauthorized } from '@/features/account/account-api';
import {
  isCurrentSession,
  replaceSession,
  trackPrivateRequest,
  useSession,
} from '@/features/account/session';
import { cartKey, putItem } from './api';

export function useCartAction(owner: Session | null) {
  const client = useQueryClient();
  return useMutation({
    mutationKey: cartKey(owner),
    mutationFn: async (action: (signal: AbortSignal) => Promise<CartQuote>) => {
      const controller = new AbortController();
      const untrack = owner && trackPrivateRequest(owner, controller);
      try {
        await client.cancelQueries({ queryKey: cartKey(owner) });
        const result = await action(controller.signal);
        if (owner && !isCurrentSession(client, owner))
          throw new Error('Sessão encerrada.');
        client.setQueryData(cartKey(owner), result);
        return result;
      } catch (error) {
        if (owner && unauthorized(error)) replaceSession(client, null, owner);
        throw error;
      } finally {
        untrack?.();
      }
    },
  });
}

export function AddToCart({ item }: { item: CartItem | null }) {
  const { data: owner } = useSession();
  const write = useCartAction(owner ?? null);
  const navigate = useNavigate();
  return (
    <>
      <Button
        disabled={!item?.quantity || owner === undefined || write.isPending}
        onClick={() =>
          item &&
          write.mutate((signal) => putItem(owner ?? null, item, true, signal), {
            onSuccess: () => void navigate({ to: '/carrinho' }),
          })
        }
      >
        Comprar NFT
      </Button>
      {write.isError && (
        <p role="alert">
          {accountMessage(write.error, 'Não foi possível adicionar o NFT.')}
        </p>
      )}
    </>
  );
}
