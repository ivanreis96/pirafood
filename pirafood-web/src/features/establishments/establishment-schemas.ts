import { z } from 'zod';

export const createEstablishmentSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do estabelecimento.'),
});

export type CreateEstablishmentFormValues = z.infer<typeof createEstablishmentSchema>;
