import { useQuery } from '@tanstack/react-query';
import Decimal from 'decimal.js';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { io } from 'socket.io-client';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  foundationEvent,
  foundationPath,
  foundationSocketPath,
  foundationStatus,
} from '@/contracts/foundation';
import { httpClient } from '@/lib/http';

const decimalInput = z.string().regex(/^\d{1,8}(?:\.\d{1,8})?$/);

export function FoundationPage() {
  const [realtime, setRealtime] = useState('Aguardando conexão');
  const [result, setResult] = useState<string>();
  const form = useForm<{ amount: string }>();
  const status = useQuery({
    queryKey: ['foundation', 'status'],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<unknown>(foundationPath, {
        signal,
      });
      return foundationStatus.parse(response.data);
    },
  });

  useEffect(() => {
    const socket = io({
      path: foundationSocketPath,
      transports: ['websocket'],
      autoConnect: false,
    });
    socket.on('connect', () => socket.emit('foundation.hello'));
    socket.on('foundation.ready', (payload: unknown) => {
      const event = foundationEvent.safeParse(payload);
      setRealtime(event.success ? event.data.message : 'Evento inválido');
    });
    socket.on('connect_error', () => setRealtime('Falha de conexão Socket.IO'));
    socket.connect();
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, []);

  return (
    <main className="mx-auto max-w-xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">Validação da fundação</h1>
      <p role="status">
        REST: {status.isPending ? 'Carregando' : status.data?.message}
      </p>
      {status.isError && <p role="alert">Falha na consulta REST.</p>}
      <p role="status">Socket.IO: {realtime}</p>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={form.handleSubmit(({ amount }) => {
          if (status.data)
            setResult(new Decimal(status.data.amount).plus(amount).toString());
        })}
      >
        <label className="grid gap-1">
          Parcela decimal
          <input
            className="rounded border p-2"
            inputMode="decimal"
            aria-invalid={!!form.formState.errors.amount}
            aria-describedby={
              form.formState.errors.amount ? 'amount-error' : undefined
            }
            {...form.register('amount', {
              validate: (value) =>
                decimalInput.safeParse(value).success ||
                'Informe um decimal com ponto.',
            })}
          />
        </label>
        <Button type="submit" disabled={!status.data}>
          Somar
        </Button>
      </form>
      {form.formState.errors.amount && (
        <p id="amount-error" role="alert">
          {form.formState.errors.amount.message}
        </p>
      )}
      {result !== undefined && <output>Soma: {result}</output>}
    </main>
  );
}
