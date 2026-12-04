import { z } from 'zod';
import { Gender } from '../../../generated/prisma/client.js';

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().min(6).max(30).nullable().optional(),
    age: z.coerce.number().int().min(13).max(120).nullable().optional(),
    gender: z
      .enum([
        Gender.MALE,
        Gender.FEMALE,
        Gender.OTHER,
        Gender.PREFER_NOT_TO_SAY,
      ])
      .nullable()
      .optional(),
    city: z.string().trim().min(1).max(100).nullable().optional(),
    district: z.string().trim().min(1).max(100).nullable().optional(),
    state: z.string().trim().min(1).max(100).nullable().optional(),
    pincode: z.string().trim().min(3).max(20).nullable().optional(),
    address: z.string().trim().min(1).max(255).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
