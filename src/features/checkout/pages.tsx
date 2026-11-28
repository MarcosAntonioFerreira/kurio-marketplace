import axios from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { io } from 'socket.io-client';
import type { Session } from '@/contracts/account';
import { networks, normalizeCatalogSearch } from '@/contracts/catalog';
import {
  orderUpdated,
  provider,
  type CartQuote,
  type OrderInput,
} from '@/contracts/checkout';
import { Button } from '@/components/ui/button';
import { accountMessage, unauthorized } from '@/features/account/account-api';
import { fetchWallets } from '@/features/account/collector-api';
import {
  isCurrentSession,
  replaceSession,
  trackPrivateRequest,
  useSession,
} from '@/features/account/session';
import { CatalogHeader, MobileDock } from '@/features/catalog/home-composition';
import { useCatalogRealtime } from '@/features/catalog/catalog-realtime';
import { cartKey, fetchOrder, putCoupon, putItem, submitOrder } from './api';
import { useCartQuery } from './basket';
import { useCartAction } from './cart-actions';

function useBasket(owner: Session | null, ready = true) {
  const client = useQueryClient();
  const notice = useCatalogRealtime(() => {
    if (!owner || isCurrentSession(client, owner))
      void client.invalidateQueries({ queryKey: cartKey(owner) });
  });
  const query = useCartQuery(owner, ready);
  return { ...query, notice };
}
function Layout({
  children,
  title,
  back,
  dock = false,
}: {
  children: ReactNode;
  title: string;
  back: 'home' | 'cart';
  dock?: boolean;
}) {
  return (
    <>
      <CatalogHeader detail>{null}</CatalogHeader>
      <main className="container-kurio purchase-page">
        <div className="purchase-heading">
          {back === 'cart' ? (
            <Link
              className="purchase-back"
              to="/carrinho"
              aria-label="Voltar ao carrinho"
            >
              ‹
            </Link>
          ) : (
            <Link
              className="purchase-back"
              to="/"
              search={normalizeCatalogSearch({})}
              aria-label="Voltar à Home"
            >
              ‹
            </Link>
          )}
          <h1>{title}</h1>
        </div>
        {children}
      </main>
      {dock && <MobileDock />}
    </>
  );
}
function Summary({ quote }: { quote: CartQuote }) {
  return (
    <dl className="purchase-totals">
      <div>
        <dt>Subtotal</dt>
        <dd>{quote.subtotal} ETH</dd>
      </div>
      <div>
        <dt>Desconto</dt>
        <dd>{quote.discount} ETH</dd>
      </div>
      <div>
        <dt>Taxa de rede</dt>
        <dd>{quote.fee} ETH</dd>
      </div>
      <div className="purchase-total">
        <dt>Total:</dt>
        <dd>{quote.total} ETH</dd>
      </div>
    </dl>
  );
}
function Loading() {
  return (
    <div
      className="purchase-skeleton"
      role="status"
      aria-label="Carregando resumo"
    />
  );
}

export function CartPage() {
  const { data: session } = useSession();
  const owner = session ?? null;
  const basket = useBasket(owner, session !== undefined);
  const mutation = useCartAction(owner);
  const [coupon, setCoupon] = useState('');
  const data = basket.data;
  const invalid = data?.lines.some((line) => line.quantity > line.maximum);
  return (
    <Layout title="Carrinho de NFTs" back="home" dock>
      {basket.notice && <p role="status">{basket.notice} Revise o carrinho.</p>}
      {basket.isError && (
        <p role="alert">
          {basket.isRefetchError
            ? 'Não foi possível atualizar a cotação. Exibindo os últimos valores disponíveis.'
            : 'Falha ao consultar carrinho.'}{' '}
          <button onClick={() => void basket.refetch()}>
            Tentar novamente
          </button>
        </p>
      )}
      {mutation.isError && (
        <p role="alert">
          {accountMessage(
            mutation.error,
            'Não foi possível atualizar o carrinho.',
          )}
        </p>
      )}
      {basket.isPending && <Loading />}
      {data && !data.lines.length && <p>Seu carrinho está vazio.</p>}
      {data && data.lines.length > 0 && (
        <div className="cart-layout">
          <ul className="cart-lines">
            {data.lines.map((line) => {
              const write = (quantity: number) =>
                mutation.mutate((signal) =>
                  putItem(
                    owner,
                    { nftId: line.nftId, editionId: line.editionId, quantity },
                    false,
                    signal,
                  ),
                );
              return (
                <li
                  className="purchase-card cart-line"
                  key={line.nftId + ':' + line.editionId}
                >
                  <img src={line.image.url} alt={line.image.alt} />
                  <div>
                    <Link to="/nfts/$id" params={{ id: line.nftId }}>
                      {line.name}
                    </Link>
                    <p>
                      {line.edition} · {line.price} ETH
                    </p>
                    {line.quantity > line.maximum && (
                      <p role="status">Disponibilidade atual: {line.maximum}</p>
                    )}
                    <div className="cart-controls">
                      <button
                        disabled={mutation.isPending || line.quantity <= 1}
                        onClick={() =>
                          write(
                            Math.max(
                              0,
                              Math.min(line.quantity - 1, line.maximum),
                            ),
                          )
                        }
                        aria-label={'Diminuir quantidade de ' + line.name}
                      >
                        −
                      </button>
                      <output aria-label={'Quantidade de ' + line.name}>
                        {line.quantity}
                      </output>
                      <button
                        disabled={
                          mutation.isPending || line.quantity >= line.maximum
                        }
                        onClick={() => write(line.quantity + 1)}
                        aria-label={'Aumentar quantidade de ' + line.name}
                      >
                        +
                      </button>
                      <button
                        disabled={mutation.isPending}
                        onClick={() => write(0)}
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <section className="purchase-card cart-summary">
            <h2>Resumo do pedido</h2>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                mutation.mutate((signal) =>
                  putCoupon(owner, coupon.trim().toUpperCase(), signal),
                );
              }}
            >
              <label htmlFor="coupon">Cupom</label>
              <div className="cart-controls">
                <input
                  id="coupon"
                  value={coupon}
                  onChange={(event) => setCoupon(event.target.value)}
                />
                <Button
                  variant="outline"
                  disabled={!coupon.trim() || mutation.isPending}
                >
                  Aplicar
                </Button>
              </div>
            </form>
            {data.coupon && (
              <p>
                {data.coupon}{' '}
                <button
                  disabled={mutation.isPending}
                  onClick={() =>
                    mutation.mutate((signal) => putCoupon(owner, '', signal))
                  }
                >
                  Remover cupom
                </button>
              </p>
            )}
            <Summary quote={data} />
            {invalid ? (
              <p role="status">Ajuste os itens indisponíveis para continuar.</p>
            ) : basket.isError || basket.isFetching ? (
              <Button disabled className="purchase-cta">
                Continuar para pagamento
              </Button>
            ) : (
              <Link className="purchase-cta" to="/pagamento">
                Continuar para pagamento
              </Link>
            )}
          </section>
        </div>
      )}
    </Layout>
  );
}

export function ProtectedPurchase({
  children,
  path,
}: {
  children: (owner: Session) => ReactNode;
  path: '/pagamento' | '/pedidos/';
}) {
  const { data: owner, isError, refetch } = useSession();
  const location = useRouterState({ select: (state) => state.location });
  const navigate = useNavigate();
  useEffect(() => {
    if (
      owner === null &&
      (location.pathname === path ||
        (path.endsWith('/') && location.pathname.startsWith(path)))
    )
      void navigate({
        to: '/login',
        search: { next: location.href },
        replace: true,
      });
  }, [owner, path, location, navigate]);
  if (isError)
    return (
      <main className="container-kurio">
        <p role="alert">Erro ao consultar sessão.</p>
        <button onClick={() => void refetch()}>Tentar novamente</button>
      </main>
    );
  return owner ? <div key={owner.id}>{children(owner)}</div> : <Loading />;
}

type PendingAttempt = { key: string; input: OrderInput };
const attemptKey = (owner: Session) => 'kurio.order.attempt.' + owner.user.id;

export function PaymentPage({ owner }: { owner: Session }) {
  const basket = useBasket(owner);
  const navigate = useNavigate();
  const client = useQueryClient();
  const wallets = useQuery({
    queryKey: ['private', owner.user.id, owner.id, 'checkout-wallets'],
    queryFn: ({ signal }) => fetchWallets(owner, signal),
  });
  const [walletId, setWalletId] = useState('');
  const [selectedProvider, setProvider] =
    useState<OrderInput['provider']>('WalletConnect');
  const [reviewed, setReviewed] = useState('');
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState<PendingAttempt | null>(() => {
    const stored = sessionStorage.getItem(attemptKey(owner));
    return stored ? (JSON.parse(stored) as PendingAttempt) : null;
  });
  const busy = useRef(false);
  const mutation = useMutation({
    mutationKey: ['private', owner.user.id, owner.id, 'submit-order'],
    mutationFn: async (entry: PendingAttempt) => {
      const controller = new AbortController();
      const untrack = trackPrivateRequest(owner, controller);
      try {
        return await submitOrder(
          owner,
          entry.input,
          entry.key,
          controller.signal,
        );
      } finally {
        untrack();
      }
    },
  });
  function store(entry: PendingAttempt | null) {
    setAttempt(entry);
    if (entry) sessionStorage.setItem(attemptKey(owner), JSON.stringify(entry));
    else sessionStorage.removeItem(attemptKey(owner));
  }
  async function confirm() {
    if (busy.current || !basket.data || !isCurrentSession(client, owner))
      return;
    busy.current = true;
    try {
      let entry = attempt;
      if (!entry) {
        const revision = basket.data.revision;
        const fresh = await basket.refetch();
        if (!isCurrentSession(client, owner)) return;
        if (fresh.isError || !fresh.data) return;
        if (fresh.data.revision !== revision || reviewed !== revision) {
          setReviewed(fresh.data.revision);
          setNotice('Revise os valores e confirme novamente.');
          return;
        }
        entry = {
          key: crypto.randomUUID(),
          input: { revision, walletId, provider: selectedProvider },
        };
        store(entry);
      }
      const order = await mutation.mutateAsync(entry);
      if (!isCurrentSession(client, owner)) return;
      await navigate({ to: '/pedidos/$id', params: { id: order.id } });
      store(null);
    } catch (error) {
      if (!isCurrentSession(client, owner)) return;
      if (unauthorized(error)) replaceSession(client, null, owner);
      else if (
        axios.isAxiosError(error) &&
        error.response &&
        error.response.status < 500
      ) {
        store(null);
        setReviewed('');
        void basket.refetch();
      }
    } finally {
      busy.current = false;
    }
  }
  const data = basket.data;
  const valid =
    data?.lines.length &&
    data.lines.every((line) => line.quantity <= line.maximum);
  const compatible =
    walletId &&
    data?.lines.every(({ network }) =>
      wallets.data?.some(
        (wallet) => wallet.id === walletId && wallet.network === network,
      ),
    );
  return (
    <Layout title="Pagamento com carteira" back="cart">
      <div className="payment-layout">
        <div>
          <fieldset disabled={!!attempt || mutation.isPending}>
            <legend>Carteira conectada</legend>
            <button
              className="payment-switch"
              type="button"
              disabled={!walletId}
              onClick={() => {
                setWalletId('');
                setReviewed('');
                setNotice('Carteira desconectada. Selecione outra carteira.');
              }}
            >
              Trocar carteira
            </button>
            {wallets.isPending && <Loading />}
            {wallets.isError && (
              <p role="alert">
                Erro ao consultar carteiras.{' '}
                <button onClick={() => void wallets.refetch()}>
                  Tentar novamente
                </button>
              </p>
            )}
            {wallets.data?.length === 0 && (
              <p>
                Cadastre uma carteira para continuar.{' '}
                <Link to="/carteiras">Gerenciar carteiras</Link>
              </p>
            )}
            {wallets.data?.map((wallet) => (
              <label className="purchase-card wallet-choice" key={wallet.id}>
                <input
                  type="radio"
                  name="wallet"
                  value={wallet.id}
                  checked={wallet.id === walletId}
                  onChange={() => {
                    setWalletId(wallet.id);
                    setReviewed('');
                  }}
                />
                <span>
                  <strong>{wallet.nickname}</strong>
                  <small>{wallet.ens || wallet.address}</small>
                  <small>Rede {networks[wallet.network]}</small>
                </span>
              </label>
            ))}
          </fieldset>
          <fieldset disabled={!!attempt || mutation.isPending}>
            <legend>Carteira e rede</legend>
            {provider.options.map((name) => (
              <label className="purchase-card provider-choice" key={name}>
                <span className="provider-mark" aria-hidden="true">
                  {name[0]}
                </span>
                {name}
                <input
                  type="radio"
                  name="provider"
                  checked={selectedProvider === name}
                  onChange={() => {
                    setProvider(name);
                    setReviewed('');
                  }}
                />
              </label>
            ))}
          </fieldset>
        </div>
        <section className="payment-review">
          <p>
            {owner.user.name} · {owner.user.email}
          </p>
          {basket.isPending && <Loading />}
          {basket.isError && (
            <p role="alert">
              {basket.isRefetchError
                ? 'Não foi possível atualizar a cotação. Exibindo os últimos valores disponíveis.'
                : 'Falha na cotação.'}{' '}
              <button onClick={() => void basket.refetch()}>
                Tentar novamente
              </button>
            </p>
          )}
          {data && <Summary quote={data} />}
          {walletId && !compatible && (
            <p role="status">Selecione uma carteira da rede dos itens.</p>
          )}
          {data && !valid && (
            <p role="status">Revise a disponibilidade no carrinho.</p>
          )}
          {(basket.notice || notice) && (
            <p role="status">
              {basket.notice} {notice}
            </p>
          )}
          {mutation.isError && (
            <p role="alert">
              {accountMessage(
                mutation.error,
                'Não recebemos a resposta. Retome a mesma tentativa.',
              )}
            </p>
          )}
          <Button
            className="purchase-cta"
            disabled={
              mutation.isPending ||
              basket.isFetching ||
              (!attempt && (!valid || !compatible || basket.isError))
            }
            onClick={() => void confirm()}
          >
            {attempt && !mutation.isPending
              ? 'Retomar pedido'
              : mutation.isPending
                ? 'Enviando…'
                : 'Confirmar compra'}
          </Button>
        </section>
      </div>
    </Layout>
  );
}

export function OrderPage({ owner, id }: { owner: Session; id: string }) {
  const client = useQueryClient();
  const key = ['private', owner.user.id, owner.id, 'order', id];
  const order = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) => {
      try {
        return await fetchOrder(owner, id, signal);
      } catch (error) {
        if (unauthorized(error)) replaceSession(client, null, owner);
        throw error;
      }
    },
    refetchInterval: (query) =>
      query.state.data?.status === 'pending' ? 4000 : false,
  });
  useEffect(() => {
    const socket = io({
      transports: ['websocket'],
      reconnectionDelay: 500,
      autoConnect: false,
    });
    let version = 0;
    const reconcile = () => {
      if (isCurrentSession(client, owner))
        void client.invalidateQueries({
          queryKey: ['private', owner.user.id, owner.id, 'order', id],
        });
    };
    socket.on('connect', () => {
      socket.emit('orders.subscribe', owner.id);
      reconcile();
    });
    socket.on('order.updated', (payload: unknown) => {
      const event = orderUpdated.safeParse(payload);
      if (
        !event.success ||
        event.data.orderId !== id ||
        event.data.version <= version
      )
        return;
      version = event.data.version;
      reconcile();
    });
    socket.connect();
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [client, id, owner]);
  useEffect(() => {
    if (order.data?.status === 'confirmed')
      void client.invalidateQueries({ queryKey: cartKey(owner) });
  }, [client, order.data?.status, owner]);
  const data = order.data;
  return (
    <Layout title="Pedido" back="cart">
      {order.isPending && <Loading />}
      {order.isError && (
        <p role="alert">
          {accountMessage(order.error, 'Erro ao carregar pedido.')}{' '}
          <button onClick={() => void order.refetch()}>Tentar novamente</button>
        </p>
      )}
      {data?.status === 'pending' && (
        <p role="status">Pedido em processamento…</p>
      )}
      {data?.status === 'declined' && (
        <section>
          <p role="status">
            Pagamento recusado. Seus itens continuam no carrinho.
          </p>
          <Link to="/pagamento">Voltar ao pagamento</Link>
        </section>
      )}
      {data?.status === 'confirmed' && (
        <section className="purchase-card order-receipt">
          <h2>Compra confirmada!</h2>
          <p>Transação: {data.transaction}</p>
          <ul>
            {data.quote.lines.map((line) => (
              <li key={line.nftId + ':' + line.editionId}>
                {line.name} · {line.edition} · {line.quantity} × {line.price}{' '}
                ETH
              </li>
            ))}
          </ul>
          <Summary quote={data.quote} />
          <Link to="/" search={normalizeCatalogSearch({})}>
            Voltar à Home
          </Link>
        </section>
      )}
    </Layout>
  );
}
