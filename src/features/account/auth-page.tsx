import { useNotification } from '@/components/ui/notification';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useRouter } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  favoriteId,
  loginInput,
  registrationForm,
  type Session,
} from '@/contracts/account';
import { assets, Icon } from '@/features/catalog/home-composition';
import { accountMessage, authenticate, writeFavorite } from './account-api';
import { privateKey, replaceSession } from './session';

export type AuthSearch = {
  next?: string;
  favorite?: string;
  desired?: boolean;
};
export function authSearch(raw: Record<string, unknown>): AuthSearch {
  const next =
    typeof raw.next === 'string' &&
    /^\/(?:[?#].*|(?:nfts\/\d{3}|perfil|carteiras|favoritos|meus-nfts|transacoes|carrinho|pagamento|pedidos\/[a-f\d-]{36})(?:[?#].*)?)?$/.test(
      raw.next,
    ) &&
    !raw.next.includes('\\')
      ? raw.next
      : undefined;
  const favorite = favoriteId.safeParse(raw.favorite);
  return {
    next,
    favorite: favorite.success ? favorite.data : undefined,
    desired: typeof raw.desired === 'boolean' ? raw.desired : undefined,
  };
}

type Fields = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export function AuthPage({
  mode,
  search,
}: {
  mode: 'login' | 'register';
  search: AuthSearch;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const client = useQueryClient();
  const router = useRouter();
  const notify = useNotification();
  const register = mode === 'register';
  const endpoint = register ? 'register' : 'login';
  const title = register ? 'Criar perfil de colecionador' : 'Entrar';
  const [authenticated, setAuthenticated] = useState<Session>();
  const form = useForm<Fields>({
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    element?.querySelector('input')?.focus({ preventScroll: true });
    return () => element?.close();
  }, []);

  async function finish() {
    await router.navigate({
      href: search.next ?? '/',
      replace: true,
      resetScroll: false,
      hashScrollIntoView: false,
    });
    const selector = search.favorite
      ? `[data-favorite-id="${search.favorite}"]`
      : '[data-auth-trigger]';
    requestAnimationFrame(() => {
      const matches = Array.from(
        document.querySelectorAll<HTMLElement>(selector),
      );
      (
        matches.find((element) => element.getClientRects().length) ??
        document.querySelector<HTMLElement>('main')
      )?.focus({ preventScroll: true });
    });
  }

  async function submit(values: Fields) {
    form.clearErrors();
    const parsed = (register ? registrationForm : loginInput).safeParse(values);
    if (!parsed.success) {
      for (const [index, issue] of parsed.error.issues.entries()) {
        const field = issue.path[0];
        if (typeof field === 'string' && field in values)
          form.setError(
            field as keyof Fields,
            { message: issue.message },
            { shouldFocus: index === 0 },
          );
      }
      return;
    }

    try {
      const owner =
        authenticated ?? (await authenticate(endpoint, parsed.data));
      if (!authenticated) {
        replaceSession(client, owner);
        setAuthenticated(owner);
        if (register) {
          notify({
            title: `Parabéns, ${owner.user.name.trim().split(/\s+/)[0]}!`,
            message:
              'Bem-vindo à comunidade Kurio. Sua jornada no universo da arte digital começa agora!',
          });
        }
      }
      if (search.favorite) {
        await writeFavorite(owner, search.favorite, search.desired ?? true);
        await client.invalidateQueries({ queryKey: privateKey });
      }
      await finish();
    } catch (error) {
      form.setError('root', {
        message: accountMessage(
          error,
          'Não foi possível concluir. Tente novamente.',
        ),
      });
    }
  }

  const providers = [
    ['google', 'Google', 20, 20],
    ['facebook', 'Facebook', 8, 16],
  ] as const;

  return (
    <dialog
      className="auth-dialog"
      aria-labelledby="auth-title"
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        if (!form.formState.isSubmitting) void finish();
      }}
    >
      <div className="auth-panel">
        <button
          className="auth-close kurio-icon-action"
          type="button"
          aria-label="Fechar autenticação"
          disabled={form.formState.isSubmitting}
          onClick={() => void finish()}
        >
          <Icon name="close" width={12} />
        </button>
        <img
          className="auth-logo"
          src={`${assets}/brand/kurio-logo.svg`}
          width="110"
          height="26"
          alt="Kurio"
        />
        <nav className="auth-tabs" aria-label="Autenticação">
          <Link
            to="/login"
            search={search}
            resetScroll={false}
            replace
            aria-current={!register ? 'page' : undefined}
          >
            Entrar
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            to="/cadastro"
            search={search}
            resetScroll={false}
            replace
            aria-current={register ? 'page' : undefined}
          >
            Criar conta
          </Link>
        </nav>
        <h1 id="auth-title">{title}</h1>
        <p className="auth-intro">
          {register
            ? 'Crie seu perfil de colecionador e conecte uma carteira quando quiser.'
            : 'Entre para gerenciar sua carteira, coleção e perfil de criador.'}
        </p>
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          {register && (
            <AuthField
              field="name"
              label="Nome de usuário"
              form={form}
              autoComplete="username"
            />
          )}
          <AuthField
            field="email"
            label="E-mail"
            placeholder={register ? 'Digite seu e-mail' : 'contato@email.com'}
            form={form}
            autoComplete="email"
          />
          <AuthField
            field="password"
            label="Senha"
            form={form}
            autoComplete={register ? 'new-password' : 'current-password'}
          />
          {register && (
            <AuthField
              field="confirmPassword"
              label="Confirmar senha"
              form={form}
              autoComplete="new-password"
            />
          )}
          {!register && (
            <span
              className="auth-forgot"
              title="Recuperação de senha indisponível nesta etapa"
            >
              Esqueceu a senha?
            </span>
          )}
          {form.formState.errors.root && (
            <p className="auth-error" role="alert">
              {form.formState.errors.root.message}
            </p>
          )}
          <Button
            className="auth-submit"
            type="submit"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting
              ? 'Aguarde…'
              : authenticated
                ? 'Tentar novamente'
                : register
                  ? 'Criar perfil'
                  : 'Entrar'}
          </Button>
        </form>
        <p className="auth-divider">Ou continue com</p>
        <div className="auth-providers">
          {providers.map(([icon, label, width, height]) => (
            <Button
              key={icon}
              type="button"
              variant="outline"
              disabled
              title="Autenticação externa indisponível"
            >
              <Icon name={icon} width={width} height={height} /> Continuar com{' '}
              {label}
            </Button>
          ))}
        </div>
        <p className="auth-switch">
          {register ? 'Já tem uma conta? ' : 'Novo na Kurio? '}
          <Link
            to={register ? '/login' : '/cadastro'}
            search={search}
            resetScroll={false}
            replace
          >
            {register ? 'Entre' : 'Crie uma conta'}
          </Link>
        </p>
      </div>
    </dialog>
  );
}

function AuthField({
  field,
  label,
  placeholder = label,
  form,
  autoComplete,
}: {
  field: keyof Fields;
  label: string;
  placeholder?: string;
  form: ReturnType<typeof useForm<Fields>>;
  autoComplete: string;
}) {
  const [visible, setVisible] = useState(false);
  const secret = field === 'password' || field === 'confirmPassword';
  const error = form.formState.errors[field]?.message;
  return (
    <div className="auth-field">
      <label className="sr-only" htmlFor={field}>
        {label}
      </label>
      <div className="auth-input">
        <input
          id={field}
          type={
            secret && !visible
              ? 'password'
              : field === 'email'
                ? 'email'
                : 'text'
          }
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={error ? `${field}-error` : undefined}
          {...form.register(field)}
        />
        {secret && (
          <button
            type="button"
            className="kurio-icon-action"
            aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${label.toLowerCase()}`}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            <Icon name="hide" width={17} height={15} />
          </button>
        )}
      </div>
      {error && (
        <p id={`${field}-error`} className="auth-error">
          {error}
        </p>
      )}
    </div>
  );
}
