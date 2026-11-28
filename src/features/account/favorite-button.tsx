import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { useState } from 'react';
import type { Session } from '@/contracts/account';
import { Icon } from '@/features/catalog/home-composition';
import {
  accountMessage,
  getFavorites,
  unauthorized,
  writeFavorite,
} from './account-api';
import {
  isCurrentSession,
  privateKey,
  replaceSession,
  trackPrivateRequest,
  useSession,
} from './session';

export const favoriteKey = (owner?: Session | null) =>
  [...privateKey, owner?.user.id, owner?.id, 'favorites'] as const;

export function FavoriteButton({
  id,
  name,
  showText,
}: {
  id: string;
  name: string;
  showText?: boolean;
}) {
  const client = useQueryClient();
  const { data: owner, isPending } = useSession();
  const router = useRouter();
  const next = useRouterState({ select: (state) => state.location.href });
  const [feedback, setFeedback] = useState('');
  const key = favoriteKey(owner);
  const mutationKey = [...key, id];
  const busy = useIsMutating({ mutationKey, exact: true }) > 0;
  const favorites = useQuery({
    queryKey: key,
    enabled: !!owner,
    staleTime: Infinity,
    queryFn: async ({ signal }) => {
      if (!owner) return [];
      try {
        return await getFavorites(owner, signal);
      } catch (error) {
        if (unauthorized(error)) replaceSession(client, null, owner);
        throw error;
      }
    },
  });
  const selected = favorites.data?.includes(id) ?? false;
  const mutation = useMutation({
    mutationKey,
    mutationFn: async ({
      session,
      desired,
    }: {
      session: Session;
      desired: boolean;
    }) => {
      if (!isCurrentSession(client, session))
        throw new Error('Sessão encerrada');
      const controller = new AbortController();
      const release = trackPrivateRequest(session, controller);
      try {
        return await writeFavorite(session, id, desired, controller.signal);
      } finally {
        release();
      }
    },
    onMutate: async ({ session, desired }) => {
      const queryKey = favoriteKey(session);
      await client.cancelQueries({ queryKey });
      if (!isCurrentSession(client, session)) return;
      const before =
        client.getQueryData<string[]>(queryKey)?.includes(id) ?? false;
      client.setQueryData<string[]>(queryKey, (ids) =>
        update(ids, id, desired),
      );
      return { before };
    },
    onSuccess: (result, { session }) => {
      if (isCurrentSession(client, session)) {
        client.setQueryData<string[]>(favoriteKey(session), (ids) =>
          update(ids, result.id, result.favorite),
        );
        setFeedback(
          result.favorite
            ? 'Adicionado aos favoritos.'
            : 'Removido dos favoritos.',
        );
      }
    },
    onError: (error, { session, desired }, context) => {
      if (!isCurrentSession(client, session)) return;
      if (context)
        client.setQueryData<string[]>(favoriteKey(session), (ids) =>
          update(ids, id, context.before),
        );
      if (unauthorized(error)) {
        replaceSession(client, null, session);
        void router.navigate({
          to: '/login',
          resetScroll: false,
          search: { next, favorite: id, desired },
        });
      } else
        setFeedback(
          accountMessage(error, 'Não foi possível atualizar os favoritos.'),
        );
    },
  });

  const label = selected
    ? `Remover ${name} dos favoritos`
    : `Favoritar ${name}`;
  return (
    <div className="favorite-control">
      <button
        type="button"
        className="favorite-button kurio-icon-action"
        aria-pressed={selected}
        aria-label={label}
        data-favorite-id={id}
        disabled={isPending || busy || (!!owner && favorites.isPending)}
        onClick={() => {
          if (client.isMutating({ mutationKey, exact: true })) return;
          if (!owner) {
            void router.navigate({
              to: '/login',
              resetScroll: false,
              search: { next, favorite: id, desired: true },
            });
            return;
          }
          if (favorites.isError) {
            void favorites.refetch();
            return;
          }
          setFeedback('');
          mutation.mutate({ session: owner, desired: !selected });
        }}
      >
        <Icon
          name={selected ? 'mobile/heart-favorite-full' : 'heart-favorite'}
          width={20}
          height={18}
        />
        {showText && <span>{selected ? 'Favoritado' : 'Favoritar'}</span>}
      </button>
      <span className="sr-only" role="status">
        {feedback ||
          (favorites.isError
            ? 'Falha ao carregar favoritos. Acione para tentar novamente.'
            : '')}
      </span>
    </div>
  );
}

function update(ids: string[] = [], id: string, desired: boolean) {
  if (!desired) return ids.filter((item) => item !== id);
  return ids.includes(id) ? ids : [...ids, id];
}
