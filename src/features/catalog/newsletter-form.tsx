import { useId, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { useNotification } from '@/components/ui/notification';

const email = z
  .string()
  .trim()
  .min(1, 'Informe seu endereço de e-mail.')
  .pipe(z.email('Informe um endereço de e-mail válido.'));

export function NewsletterForm() {
  const id = useId();
  const [error, setError] = useState('');
  const notify = useNotification();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = email.safeParse(new FormData(form).get('email'));
    if (!result.success) {
      setError(result.error.issues[0].message);
      form.querySelector('input')?.focus();
      return;
    }
    setError('');
    form.reset();
    notify({ title: 'Obrigado por se inscrever!', message: 'Fique ligado!' });
  }

  return (
    <>
      <form className="newsletter-preview" noValidate onSubmit={submit}>
        <label htmlFor={id} className="sr-only">
          E-mail para newsletter
        </label>
        <input
          id={id}
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="digite seu e-mail..."
          aria-invalid={!!error}
          aria-describedby={error ? id + '-error' : undefined}
          onChange={() => {
            if (error) setError('');
          }}
        />
        <button type="submit">Enviar</button>
      </form>
      {error && (
        <p id={id + '-error'} className="newsletter-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
