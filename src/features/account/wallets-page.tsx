import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import type { Session } from '@/contracts/account';
import { networks } from '@/contracts/catalog';
import {
  walletInput,
  type Wallet,
  type WalletInput,
} from '@/contracts/collector';
import { accountMessage } from './account-api';
import { fetchWallets, removeWallet, saveWallet } from './collector-api';
import {
  collectorKey,
  useCollectorMutation,
  useCollectorQuery,
} from './collector-query';

const slots = [
  ['primary', 'Carteira principal'],
  ['secondary', 'Carteira secundária'],
] as const;

export function WalletsPage({ owner }: { owner: Session }) {
  const wallets = useCollectorQuery(owner, 'wallets', fetchWallets);
  return (
    <div className="wallets-page">
      {wallets.isPending && <p role="status">Carregando carteiras…</p>}
      {wallets.isError && (
        <div role="alert">
          <p>Não foi possível carregar as carteiras.</p>
          <Button onClick={() => void wallets.refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}
      {wallets.data &&
        slots.map(([role, title]) => (
          <WalletSlot
            key={role}
            owner={owner}
            role={role}
            title={title}
            wallet={wallets.data.find((wallet) => wallet.role === role)}
          />
        ))}
    </div>
  );
}

function WalletSlot({
  owner,
  role,
  title,
  wallet,
}: {
  owner: Session;
  role: Wallet['role'];
  title: string;
  wallet?: Wallet;
}) {
  const client = useQueryClient();
  const [editing, setEditing] = useState(role === 'primary' && !wallet);
  const dialog = useRef<HTMLDialogElement>(null);
  const mutation = useCollectorMutation(
    owner,
    'wallet-removal',
    (id: string, signal) => removeWallet(owner, id, signal),
    'Carteira removida',
    () => {
      dialog.current?.close();
      client.setQueryData<Wallet[]>(collectorKey(owner, 'wallets'), (items) =>
        items?.filter((item) => item.id !== wallet?.id),
      );
      setEditing(false);
    },
  );
  return (
    <section className="wallet-slot">
      <header>
        <h1>{title}</h1>
        {!editing && (
          <button type="button" onClick={() => setEditing(true)}>
            {wallet ? 'Editar' : 'Adicionar'}
          </button>
        )}
      </header>
      {role === 'primary' && (
        <p>
          Estas carteiras ficam disponíveis no pagamento e para receber NFTs
          comprados.
        </p>
      )}
      {!editing && !wallet && (
        <p>
          Você ainda não adicionou uma carteira{' '}
          {role === 'primary' ? 'principal' : 'secundária'}.
        </p>
      )}
      {!editing && wallet && (
        <div className="wallet-summary">
          <strong>{wallet.nickname}</strong>
          <p>
            {networks[wallet.network]} · {wallet.provider}
          </p>
          <p>{wallet.address}</p>
          {wallet.balance && (
            <p>
              Saldo simulado: {wallet.balance.available}{' '}
              {wallet.balance.currency}
            </p>
          )}
          <Button variant="outline" onClick={() => dialog.current?.showModal()}>
            Remover carteira
          </Button>
        </div>
      )}
      {editing && (
        <WalletForm
          key={wallet?.id ?? role}
          owner={owner}
          wallet={wallet}
          role={role}
          close={() => setEditing(false)}
        />
      )}
      <dialog
        ref={dialog}
        className="logout-dialog"
        aria-label="Remover carteira"
        onCancel={(event) => {
          if (mutation.isPending) event.preventDefault();
        }}
      >
        <h2>Remover esta carteira?</h2>
        <p>{wallet?.nickname}</p>
        {mutation.isError && (
          <p role="alert">
            {accountMessage(
              mutation.error,
              'Não foi possível remover a carteira.',
            )}
          </p>
        )}
        <div className="logout-actions">
          <Button
            type="button"
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => dialog.current?.close()}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!wallet || mutation.isPending}
            onClick={() => {
              if (wallet) mutation.mutate(wallet.id);
            }}
          >
            Confirmar remoção
          </Button>
        </div>
      </dialog>
    </section>
  );
}

const fields = [
  ['name', 'Nome de exibição'],
  ['nickname', 'Apelido da carteira'],
  ['network', 'Rede'],
  ['profileName', 'Nome do perfil'],
  ['address', 'Endereço da carteira'],
  ['alternate', 'ENS ou carteira secundária (opcional)'],
  ['provider', 'Tipo de carteira'],
  ['referral', 'Código de indicação'],
  ['email', 'E-mail'],
  ['ens', 'Nome ENS'],
] as const;

function WalletForm({
  owner,
  wallet,
  role,
  close,
}: {
  owner: Session;
  wallet?: Wallet;
  role: Wallet['role'];
  close: () => void;
}) {
  const client = useQueryClient();
  const form = useForm<
    Omit<WalletInput, 'network' | 'provider'> & {
      network: WalletInput['network'] | '';
      provider: WalletInput['provider'] | '';
    }
  >({
    defaultValues: wallet ?? {
      name: owner.user.name,
      nickname: '',
      network: '',
      profileName: owner.user.name,
      address: '',
      alternate: '',
      provider: '',
      referral: '',
      email: owner.user.email,
      ens: '',
      role,
    },
  });
  const mutation = useCollectorMutation(
    owner,
    'wallet',
    (input: WalletInput, signal) =>
      saveWallet(owner, wallet?.id, input, signal),
    'Carteira salva',
    (value) => {
      client.setQueryData<Wallet[]>(
        collectorKey(owner, 'wallets'),
        (items = []) => [
          ...items.filter((item) => item.id !== value.id),
          value,
        ],
      );
      close();
    },
  );
  return (
    <form
      className="collector-form"
      noValidate
      onSubmit={form.handleSubmit((value) => {
        const parsed = walletInput.safeParse(value);
        if (!parsed.success) {
          form.setError('root', { message: parsed.error.issues[0].message });
          return;
        }
        form.clearErrors();
        mutation.mutate(parsed.data);
      })}
    >
      <div className="collector-fields">
        {fields.map(([key, label]) => (
          <label key={key}>
            {label}
            {key === 'network' ? (
              <select aria-label={label} {...form.register(key)}>
                <option value="">Selecione uma rede</option>
                {Object.entries(networks).map(([value, name]) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              </select>
            ) : key === 'provider' ? (
              <select aria-label={label} {...form.register(key)}>
                <option value="">Selecione uma carteira</option>
                {['MetaMask', 'WalletConnect', 'Coinbase', 'Phantom'].map(
                  (value) => (
                    <option key={value}>{value}</option>
                  ),
                )}
              </select>
            ) : (
              <input
                type={key === 'email' ? 'email' : 'text'}
                {...form.register(key)}
              />
            )}
          </label>
        ))}
      </div>
      {(form.formState.errors.root || mutation.isError) && (
        <p role="alert">
          {form.formState.errors.root?.message ??
            accountMessage(
              mutation.error,
              'Não foi possível salvar a carteira.',
            )}
        </p>
      )}
      <div className="collector-actions">
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Salvando…' : 'Salvar carteira'}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={mutation.isPending}
          onClick={close}
        >
          Cancelar edição
        </Button>
      </div>
    </form>
  );
}
