import { delay, http, HttpResponse } from 'msw';
import { z } from 'zod';
import { catalogSearch, eth } from '@/contracts/catalog';
import {
  catalogNetwork,
  getNft,
  listNfts,
  resetCatalog,
  updateNft,
} from './store';

async function simulateNetwork(q?: string) {
  const network = catalogNetwork(q);
  await delay(network.delay);
  if (network.failure === 'offline-once') return HttpResponse.error();
  if (network.failure === 'error-once')
    return error('UNAVAILABLE', 'Catálogo temporariamente indisponível.', 503);
}

function error(code: string, message: string, status: number) {
  return HttpResponse.json({ code, message }, { status });
}

const action = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('update'),
    id: z.string(),
    price: eth,
    quantity: z.number().int().nonnegative(),
  }),
  z.object({ type: z.literal('reset') }),
  z.object({ type: z.literal('duplicate') }),
  z.object({ type: z.literal('old') }),
  z.object({ type: z.literal('disconnect') }),
  z.object({ type: z.literal('fail-list') }),
]);
type Update = NonNullable<ReturnType<typeof updateNft>>;
let latestEvent: Update | undefined;

export function catalogHandlers(
  publish: (event: Update) => void,
  disconnect: () => void,
) {
  let failNextList = false;
  return [
    http.get('/api/nfts', async ({ request }) => {
      if (failNextList) {
        failNextList = false;
        return error('CATALOG_UNAVAILABLE', 'Catálogo indisponível.', 503);
      }
      const raw = Object.fromEntries(new URL(request.url).searchParams);
      const result = catalogSearch.safeParse(raw);
      if (!result.success)
        return HttpResponse.json(
          {
            code: 'INVALID_QUERY',
            message: 'Parâmetros inválidos.',
            fieldErrors: result.error.flatten().fieldErrors,
          },
          { status: 400 },
        );
      const snapshot = listNfts(result.data);
      return (
        (await simulateNetwork(result.data.q)) ?? HttpResponse.json(snapshot)
      );
    }),
    http.get('/api/nfts/:id', async ({ params }) => {
      const item = getNft(String(params.id));
      const failure = await simulateNetwork();
      return (
        failure ??
        (item
          ? HttpResponse.json(item)
          : error('NFT_NOT_FOUND', 'NFT não encontrado.', 404))
      );
    }),
    http.post('/api/mock/catalog', async ({ request }) => {
      const parsed = action.safeParse(await request.json().catch(() => null));
      if (!parsed.success)
        return error('INVALID_ACTION', 'Cenário inválido.', 400);
      const command = parsed.data;
      switch (command.type) {
        case 'reset':
          failNextList = false;
          resetCatalog();
          if (latestEvent) disconnect();
          latestEvent = undefined;
          break;
        case 'update': {
          const event = updateNft(command.id, command.price, command.quantity);
          if (!event) return error('NFT_NOT_FOUND', 'NFT não encontrado.', 404);
          latestEvent = event;
          publish(event);
          break;
        }
        case 'duplicate':
          if (latestEvent) publish(latestEvent);
          break;
        case 'old':
          if (latestEvent)
            publish({
              ...latestEvent,
              eventId: 'outdated',
              version: latestEvent.version - 1,
            });
          break;
        case 'disconnect':
          disconnect();
          break;
        case 'fail-list':
          failNextList = true;
          break;
      }
      return new HttpResponse(null, { status: 204 });
    }),
  ];
}
