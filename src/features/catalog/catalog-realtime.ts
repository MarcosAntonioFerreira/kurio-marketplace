import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { nftUpdated } from '@/contracts/catalog';
import { catalogKeys } from './catalog-api';

export function useCatalogRealtime(onReconcile?: () => void) {
  const queryClient = useQueryClient();
  const reconcileExtra = useEffectEvent(() => onReconcile?.());
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let socket: Socket | undefined;
    const versions = new Map<string, number>();
    const events = new Set<string>();
    let connected = false;
    let active = true;

    async function reconcile() {
      reconcileExtra();
      await queryClient.cancelQueries({ queryKey: catalogKeys.all });
      if (active)
        await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
    }

    function subscribe() {
      socket?.emit('catalog.subscribe');
      if (connected) void reconcile();
      connected = true;
    }
    function update(payload: unknown) {
      const result = nftUpdated.safeParse(payload);
      if (!result.success) return;
      const { eventId, nftId, version } = result.data;
      if (events.has(eventId) || version <= (versions.get(nftId) ?? 0)) return;
      events.add(eventId);
      if (events.size > 256) {
        const oldest = events.values().next();
        if (!oldest.done) events.delete(oldest.value);
      }
      versions.set(nftId, version);
      setNotice(`Preço ou disponibilidade atualizados para #${nftId}.`);
      void reconcile();
    }
    void import('socket.io-client').then(({ io }) => {
      if (!active) return;
      socket = io({
        transports: ['websocket'],
        autoConnect: false,
        reconnectionDelay: 500,
      });
      socket.on('connect', subscribe);
      socket.on('nft.updated', update);
      socket.connect();
    });

    return () => {
      active = false;
      socket?.removeAllListeners();
      socket?.disconnect();
    };
  }, [queryClient]);

  return notice;
}
