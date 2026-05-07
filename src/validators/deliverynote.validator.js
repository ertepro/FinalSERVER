import { z } from 'zod';

const workerSchema = z.object({
  name: z.string().min(1, 'Worker name required'),
  hours: z.number().positive('Hours must be positive'),
});

export const createDeliveryNoteSchema = z
  .object({
    project: z.string().min(1, 'Project ID is required'),
    client: z.string().min(1, 'Client ID is required'),
    format: z.enum(['material', 'hours']),
    description: z.string().optional(),
    workDate: z.string().optional(),
    // Material
    material: z.string().optional(),
    quantity: z.number().positive().optional(),
    unit: z.string().optional(),
    // Hours
    hours: z.number().positive().optional(),
    workers: z.array(workerSchema).optional(),
  })
  .refine(
    (data) => {
      if (data.format === 'material') return !!data.material;
      if (data.format === 'hours') return data.hours !== undefined || (data.workers && data.workers.length > 0);
      return true;
    },
    { message: 'Missing required fields for the selected format' }
  );

export const signDeliveryNoteSchema = z.object({
  signatureData: z.string().min(1, 'Signature data is required'),
});
