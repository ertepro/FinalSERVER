import { z } from 'zod';

const addressSchema = z.object({
  street: z.string().optional(),
  number: z.string().optional(),
  postal: z.string().optional(),
  city: z.string().optional(),
  province: z.string().optional(),
});

export const createProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required'),
  projectCode: z.string().min(1, 'Project code is required'),
  client: z.string().min(1, 'Client ID is required'),
  address: addressSchema.optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  notes: z.string().optional(),
  active: z.boolean().optional(),
});

export const updateProjectSchema = createProjectSchema.partial();
