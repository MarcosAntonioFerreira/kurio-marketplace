import { toSocketIo } from '@mswjs/socket.io-binding';
import { http, HttpResponse, ws } from 'msw';
import { foundationPath } from '@/contracts/foundation';

// MSW strips the default Socket.IO transport path before matching the URL.
const socket = ws.link('/');

export const handlers = [
  http.get(`/api${foundationPath}`, () =>
    HttpResponse.json({ message: 'Resposta interceptada', amount: '0.1' }),
  ),
  socket.addEventListener('connection', (connection) => {
    const { client } = toSocketIo(connection);
    client.on('foundation.hello', () => {
      client.emit('foundation.ready', {
        message: 'Evento recebido pelo protocolo',
      });
    });
  }),
];
