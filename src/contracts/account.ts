import { z } from 'zod';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Informe um e-mail válido.'));
const password = z.string().min(8, 'Use ao menos 8 caracteres.').max(128);
export const loginInput = z.object({ email, password });
export const registerInput = loginInput.extend({
  name: z.string().trim().min(2, 'Informe seu nome de usuário.').max(60),
});
export const registrationForm = registerInput
  .extend({
    confirmPassword: z.string(),
  })
  .refine((input) => input.password === input.confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas precisam coincidir.',
  });

export const session = z.object({
  id: z.string(),
  expiresAt: z.number().int(),
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.email(),
    avatar: z.string().nullable().optional(),
  }),
});
export const favoriteId = z.string().regex(/^\d{3}$/);
export const favoritesResponse = z.object({ ids: z.array(favoriteId) });
export const favoriteResponse = z.object({
  id: favoriteId,
  favorite: z.boolean(),
});
export const accountError = z.object({ code: z.string(), message: z.string() });
export type Session = z.infer<typeof session>;
export type LoginInput = z.infer<typeof loginInput>;
export type RegistrationInput = z.infer<typeof registerInput>;
