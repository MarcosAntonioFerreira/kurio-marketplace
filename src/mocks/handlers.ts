import { toSocketIo } from '@mswjs/socket.io-binding';
import { http, HttpResponse, ws } from 'msw';
import { foundationPath } from '@/contracts/foundation';
import type { NftUpdated } from '@/contracts/catalog';
import { accountHandlers } from './account/handlers';
import { catalogHandlers } from './catalog/handlers';

// MSW strips the default Socket.IO transport path before matching the URL.
const socket = ws.link('/');
const subscribers = new Map<
  string,
  { publish: (event: NftUpdated) => void; close: () => void }
>();

export const handlers = [
  ...accountHandlers,
  http.get(`/api${foundationPath}`, () =>
    HttpResponse.json({ message: 'Resposta interceptada', amount: '0.1' }),
  ),
  socket.addEventListener('connection', (connection) => {
    const { client } = toSocketIo(connection);
    const raw = connection.client;
    client.on('foundation.hello', () => {
      client.emit('foundation.ready', {
        message: 'Evento recebido pelo protocolo',
      });
    });
    client.on('catalog.subscribe', () => {
      subscribers.set(raw.id, {
        publish: (event) => client.emit('nft.updated', event),
        close: () => raw.close(),
      });
    });
    // The binding supplies the handshake; keep long-lived mock sessions alive.
    const heartbeat = window.setInterval(() => raw.send('2'), 20000);
    raw.addEventListener(
      'close',
      () => {
        window.clearInterval(heartbeat);
        subscribers.delete(raw.id);
      },
      { once: true },
    );
  }),
  ...catalogHandlers(
    (event) => subscribers.forEach((subscriber) => subscriber.publish(event)),
    () => {
      const open = [...subscribers.values()];
      subscribers.clear();
      open.forEach((subscriber) => subscriber.close());
    },
  ),
];
