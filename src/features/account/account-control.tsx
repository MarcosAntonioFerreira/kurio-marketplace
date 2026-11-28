import { useQueryClient } from '@tanstack/react-query';
import { Link, useRouter, useRouterState } from '@tanstack/react-router';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Icon } from '@/features/catalog/home-composition';
import { accountMessage, endSession, unauthorized } from './account-api';
import { replaceSession, useSession } from './session';

export function AccountControl({
  compact = false,
  sidebar = false,
}: {
  compact?: boolean;
  sidebar?: boolean;
}) {
  const { data: owner, isPending } = useSession();
  const client = useQueryClient();
  const router = useRouter();
  const next = useRouterState({ select: (state) => state.location.href });
  const id = useId();
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuAction = useRef<HTMLButtonElement>(null);
  const confirmation = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const firstName = owner?.user.name.trim().split(/\s+/)[0];
  const label = owner ? `Logado: ${firstName}` : 'Entrar';

  useEffect(() => {
    if (!open || !owner) return;
    function outside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !container.current?.contains(event.target)
      )
        setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open, owner]);

  function closeConfirmation() {
    confirmation.current?.close();
    trigger.current?.focus({ preventScroll: true });
  }

  async function confirm() {
    if (!owner || busy) return;
    setBusy(true);
    setError('');
    try {
      await endSession(owner);
      closeConfirmation();
      replaceSession(client, null, owner);
    } catch (reason) {
      if (unauthorized(reason)) {
        closeConfirmation();
        replaceSession(client, null, owner);
      } else setError(accountMessage(reason, 'Não foi possível sair.'));
    } finally {
      setBusy(false);
    }
  }

  function requestLogout() {
    setOpen(false);
    setError('');
    confirmation.current?.showModal();
    cancel.current?.focus();
  }
  const dialog = (
    <dialog
      ref={confirmation}
      className="logout-dialog"
      aria-labelledby={id + '-title'}
      aria-describedby={id + '-description'}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) closeConfirmation();
      }}
    >
      <h2 id={id + '-title'}>Deseja sair da sua conta?</h2>
      <p id={id + '-description'}>
        Você poderá entrar novamente a qualquer momento.
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="logout-actions">
        <Button
          ref={cancel}
          variant="outline"
          type="button"
          disabled={busy}
          onClick={closeConfirmation}
        >
          Cancelar
        </Button>
        <Button type="button" disabled={busy} onClick={() => void confirm()}>
          Sair da conta
        </Button>
      </div>
    </dialog>
  );
  if (sidebar)
    return (
      <>
        <button
          ref={trigger}
          type="button"
          className="collector-logout"
          onClick={requestLogout}
        >
          <Icon name="login-logout" width={18} /> Sair
        </button>
        {dialog}
      </>
    );

  return (
    <div
      className={
        compact ? 'account-control account-compact' : 'account-control'
      }
      ref={container}
      onPointerEnter={(event) => {
        if (
          owner &&
          event.pointerType === 'mouse' &&
          !confirmation.current?.open
        )
          setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (
          event.pointerType === 'mouse' &&
          document.activeElement !== menuAction.current
        )
          setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open && !confirmation.current?.open) {
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        data-auth-trigger
        className={compact ? 'dock-action kurio-icon-action' : 'entry-label'}
        aria-label={label}
        aria-expanded={owner ? open : undefined}
        aria-controls={owner && open ? id : undefined}
        disabled={isPending}
        onClick={(event) => {
          if (!owner) {
            void router.navigate({
              to: '/login',
              search: { next },
              resetScroll: false,
            });
            return;
          }
          setOpen(
            event.detail > 0 &&
              window.matchMedia('(hover: hover) and (pointer: fine)').matches
              ? true
              : !open,
          );
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && owner) {
            event.preventDefault();
            setOpen(true);
            requestAnimationFrame(() => menuAction.current?.focus());
          }
        }}
      >
        {owner?.user.avatar ? (
          <img
            src={owner.user.avatar}
            className="account-avatar account-avatar-small"
            alt=""
          />
        ) : (
          <Icon
            name={
              compact ? 'mobile/user-full' : owner ? 'user' : 'login-logout'
            }
            width={15}
            height={17}
          />
        )}
        {!compact && label}
        {!compact && owner && (
          <Icon name="desktop/arrow-down" width={14} height={14} />
        )}
      </button>
      {owner && open && (
        <div className="account-dropdown" id={id} aria-label="Opções da conta">
          <Link to="/perfil" onClick={() => setOpen(false)}>
            Meu perfil
          </Link>
          <button ref={menuAction} type="button" onClick={requestLogout}>
            Sair
          </button>
        </div>
      )}
      {dialog}
    </div>
  );
}
