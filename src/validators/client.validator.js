import { z } from 'zod';

const addressSchema = z.object({
  street: z.string().optional(),
  number: z.string().optional(),
  postal: z.string().optional(),
  city: z.string().optional(),
  province: z.string().optional(),
});

export const createClientSchema = z.object({
  name: z.string().min(1, 'Client name is required'),
  cif: z.string().min(1, 'Tax ID (CIF) is required'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: addressSchema.optional(),
});

export const updateClientSchema = createClientSchema.partial();
