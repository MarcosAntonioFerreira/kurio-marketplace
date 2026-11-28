import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  passwordForm,
  profileInput,
  type Profile,
  type ProfileInput,
} from '@/contracts/collector';
import type { Session } from '@/contracts/account';
import { Icon } from '@/features/catalog/home-composition';
import { accountMessage } from './account-api';
import { fetchProfile, updatePassword, updateProfile } from './collector-api';
import {
  collectorKey,
  useCollectorMutation,
  useCollectorQuery,
} from './collector-query';
import { replaceSession } from './session';

export function ProfilePage({ owner }: { owner: Session }) {
  const profile = useCollectorQuery(owner, 'profile', fetchProfile);
  return (
    <>
      <h1>Perfil do colecionador</h1>
      {profile.isPending && <p role="status">Carregando perfil…</p>}
      {profile.isError && (
        <div role="alert">
          <p>Não foi possível carregar o perfil.</p>
          <Button onClick={() => void profile.refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}
      {profile.data && <ProfileForm owner={owner} profile={profile.data} />}
    </>
  );
}

const fields = [
  ['name', 'Nome de exibição'],
  ['username', 'Nome de usuário'],
  ['email', 'E-mail'],
  ['ens', 'Nome ENS'],
  ['walletNickname', 'Apelido da carteira'],
] as const;

function ProfileForm({ owner, profile }: { owner: Session; profile: Profile }) {
  const client = useQueryClient();
  const file = useRef<HTMLInputElement>(null);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [avatarError, setAvatarError] = useState('');
  const form = useForm({ defaultValues: profile });
  const save = useCollectorMutation(
    owner,
    'profile',
    (input: ProfileInput, signal) => updateProfile(owner, input, signal),
    'Perfil atualizado',
    (data) => {
      client.setQueryData(collectorKey(owner, 'profile'), data);
      form.reset(data);
      setAvatar(data.avatar);
      replaceSession(
        client,
        {
          ...owner,
          user: {
            ...owner.user,
            name: data.name,
            email: data.email,
            avatar: data.avatar,
          },
        },
        owner,
      );
    },
  );

  async function upload(selected?: File) {
    if (!selected) return;
    setAvatarError('');
    if (
      selected.size > 250000 ||
      !['image/png', 'image/jpeg', 'image/webp'].includes(selected.type)
    ) {
      setAvatarError('Selecione uma imagem PNG, JPEG ou WebP de até 250 KB.');
      return;
    }
    try {
      const image = await createImageBitmap(selected);
      image.close();
      const reader = new FileReader();
      reader.onload = () => setAvatar(String(reader.result));
      reader.onerror = () =>
        setAvatarError('Não foi possível carregar a imagem.');
      reader.readAsDataURL(selected);
    } catch {
      setAvatarError('Não foi possível abrir a imagem.');
    }
  }

  return (
    <>
      <form
        className="collector-form"
        noValidate
        onSubmit={form.handleSubmit((value) => {
          const parsed = profileInput.safeParse({ ...value, avatar });
          if (!parsed.success) {
            form.setError('root', { message: parsed.error.issues[0].message });
            return;
          }
          form.clearErrors();
          save.mutate(parsed.data);
        })}
      >
        <div className="collector-fields">
          {fields.map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                type={key === 'email' ? 'email' : 'text'}
                {...form.register(key)}
              />
            </label>
          ))}
          <div className="collector-avatar">
            <span>Avatar</span>
            <div>
              {avatar ? (
                <img className="account-avatar" src={avatar} alt="Avatar" />
              ) : (
                <span className="avatar-placeholder">
                  <Icon name="desktop/image" />
                </span>
              )}
              <input
                ref={file}
                type="file"
                className="sr-only"
                tabIndex={-1}
                aria-label="Arquivo do avatar"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => {
                  const selected = event.currentTarget.files?.[0];
                  event.currentTarget.value = '';
                  void upload(selected);
                }}
              />
              <Button type="button" onClick={() => file.current?.click()}>
                Alterar
              </Button>
              <button
                type="button"
                disabled={!avatar}
                onClick={() => setAvatar(null)}
              >
                Remover
              </button>
            </div>
            {avatarError && <p role="alert">{avatarError}</p>}
          </div>
        </div>
        {(form.formState.errors.root || save.isError) && (
          <p role="alert">
            {form.formState.errors.root?.message ??
              accountMessage(save.error, 'Não foi possível salvar o perfil.')}
          </p>
        )}
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Salvando…' : 'Salvar perfil'}
        </Button>
      </form>
      <PasswordFields owner={owner} />
    </>
  );
}

function PasswordFields({ owner }: { owner: Session }) {
  const form = useForm({
    defaultValues: { currentPassword: '', password: '', confirmPassword: '' },
  });
  const save = useCollectorMutation(
    owner,
    'password',
    (input: { currentPassword: string; password: string }, signal) =>
      updatePassword(owner, input, signal),
    'Senha alterada',
    () => form.reset(),
  );
  const [visible, setVisible] = useState<string>();
  const names = [
    ['currentPassword', 'Senha atual'],
    ['password', 'Nova senha'],
    ['confirmPassword', 'Confirmar nova senha'],
  ] as const;
  return (
    <form
      className="collector-form collector-password"
      onSubmit={form.handleSubmit((data) => {
        const parsed = passwordForm.safeParse(data);
        if (!parsed.success) {
          form.setError('root', { message: parsed.error.issues[0].message });
          return;
        }
        form.clearErrors();
        save.mutate({
          currentPassword: parsed.data.currentPassword,
          password: parsed.data.password,
        });
      })}
    >
      <h2>Alterar senha</h2>
      {names.map(([key, label]) => (
        <label key={key}>
          {label}
          <span className="collector-secret">
            <input
              type={visible === key ? 'text' : 'password'}
              autoComplete={
                key === 'currentPassword' ? 'current-password' : 'new-password'
              }
              {...form.register(key)}
            />
            <button
              type="button"
              className="kurio-icon-action"
              aria-label={`Alternar visibilidade de ${label.toLowerCase()}`}
              onClick={() => setVisible(visible === key ? undefined : key)}
            >
              <Icon name="hide" width={17} height={15} />
            </button>
          </span>
        </label>
      ))}
      {(form.formState.errors.root || save.isError) && (
        <p role="alert">
          {form.formState.errors.root?.message ??
            accountMessage(save.error, 'Não foi possível alterar a senha.')}
        </p>
      )}
      <Button type="submit" disabled={save.isPending}>
        Salvar senha
      </Button>
    </form>
  );
}
