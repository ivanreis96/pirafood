import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do produto.'),
  description: z
    .string()
    .transform((val) => {
      const trimmed = val.trim();
      return trimmed === '' ? null : trimmed;
    })
    .nullable()
    .optional(),
  priceInCents: z
    .number({ invalid_type_error: 'Informe um preco valido.' })
    .int('O preco deve ser em centavos.')
    .positive('O preco deve ser maior que zero.'),
});

export type CreateProductFormValues = z.infer<typeof createProductSchema>;

export const updateProductSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do produto.').optional(),
  description: z
    .string()
    .transform((val) => {
      const trimmed = val.trim();
      return trimmed === '' ? null : trimmed;
    })
    .nullable()
    .optional(),
  priceInCents: z
    .number({ invalid_type_error: 'Informe um preco valido.' })
    .int('O preco deve ser em centavos.')
    .positive('O preco deve ser maior que zero.')
    .optional(),
});

export type UpdateProductFormValues = z.infer<typeof updateProductSchema>;
