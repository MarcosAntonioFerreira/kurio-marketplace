import { z } from 'zod';

export const foundationPath = '/foundation/status';
export const foundationSocketPath = '/socket.io';
export const foundationStatus = z.object({
  message: z.string(),
  amount: z.string().regex(/^\d+\.\d+$/),
});
export const foundationEvent = z.object({ message: z.string() });
