import { collectorHandlers } from './account/collector-handlers';
import { toSocketIo } from '@mswjs/socket.io-binding';
import { http, HttpResponse, ws } from 'msw';
import { foundationPath } from '@/contracts/foundation';
import type { NftUpdated } from '@/contracts/catalog';
import { accountHandlers } from './account/handlers';
import { catalogHandlers } from './catalog/handlers';
import { currentSession } from './account/store';
import { checkoutHandlers } from './checkout/handlers';
import { orderUpdated, type OrderUpdated } from '@/contracts/checkout';

// MSW strips the default Socket.IO transport path before matching the URL.
const socket = ws.link('/');
const orders = new Map<
  string,
  {
    publish: (user: string, event: OrderUpdated) => void;
    replay: (sessionId: string, event: OrderUpdated) => boolean;
    close: () => void;
  }
>();
const subscribers = new Map<
  string,
  { publish: (event: NftUpdated) => void; close: () => void }
>();

export const handlers = [
  ...accountHandlers,
  ...collectorHandlers,
  ...checkoutHandlers((user, event) =>
    orders.forEach((subscriber) => subscriber.publish(user, event)),
  ),
  http.post('/api/mock/checkout/replay-order-event', async ({ request }) => {
    const input = orderUpdated.safeParse(
      await request.json().catch(() => null),
    );
    const session = currentSession();
    if (!session) return new HttpResponse(null, { status: 401 });
    if (!input.success) return new HttpResponse(null, { status: 400 });
    // Inject only a protocol envelope on the current socket to exercise the
    // client's protection even if a stale frame reaches this subscription.
    const delivered = [...orders.values()].filter((subscriber) =>
      subscriber.replay(session.id, input.data),
    ).length;
    return HttpResponse.json({ delivered });
  }),
  http.get(`/api${foundationPath}`, () =>
    HttpResponse.json({ message: 'Resposta interceptada', amount: '0.1' }),
  ),
  socket.addEventListener('connection', (connection) => {
    const { client } = toSocketIo(connection);
    const raw = connection.client;
    client.on('orders.subscribe', (_event, sessionId: unknown) => {
      orders.set(raw.id, {
        publish: (user, event) => {
          const session = currentSession();
          if (session && session.id === sessionId && session.user.id === user)
            client.emit('order.updated', event);
        },
        replay: (activeId, event) => {
          if (activeId !== sessionId) return false;
          client.emit('order.updated', event);
          return true;
        },
        close: () => raw.close(),
      });
    });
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
        orders.delete(raw.id);
      },
      { once: true },
    );
  }),
  ...catalogHandlers(
    (event) => subscribers.forEach((subscriber) => subscriber.publish(event)),
    () => {
      const open = [...subscribers.values(), ...orders.values()];
      subscribers.clear();
      orders.clear();
      open.forEach((subscriber) => subscriber.close());
    },
  ),
];
