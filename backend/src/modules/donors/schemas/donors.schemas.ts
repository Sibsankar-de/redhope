import { z } from 'zod';
import {
  bloodGroupSchema,
  paginationQuerySchema,
} from '../../../common/schemas/common.schemas.js';

export const registerSelfDonorSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(6).max(30).optional(),
  bloodGroup: bloodGroupSchema,
  age: z.number().int().min(18).max(65).optional(),
  weightKg: z.number().min(45).max(250).optional(),
  isAvailable: z.boolean().default(true),
  lastDonationDate: z.coerce.date().optional(),
  city: z.string().trim().min(1).max(100).optional(),
  state: z.string().trim().min(1).max(100).optional(),
  address: z.string().trim().min(1).max(255).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  medicalNotes: z.string().trim().max(1000).optional(),
});

export const updateSelfDonorSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().min(6).max(30).nullable().optional(),
    bloodGroup: bloodGroupSchema.optional(),
    age: z.number().int().min(18).max(65).nullable().optional(),
    weightKg: z.number().min(45).max(250).nullable().optional(),
    isAvailable: z.boolean().optional(),
    lastDonationDate: z.coerce.date().nullable().optional(),
    city: z.string().trim().min(1).max(100).nullable().optional(),
    state: z.string().trim().min(1).max(100).nullable().optional(),
    address: z.string().trim().min(1).max(255).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    medicalNotes: z.string().trim().max(1000).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const createManagedDonorSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
  bloodGroup: bloodGroupSchema,
  age: z.number().int().min(18).max(65).optional(),
  weightKg: z.number().min(45).max(250).optional(),
  isAvailable: z.boolean().default(true),
  lastDonationDate: z.coerce.date().optional(),
  city: z.string().trim().min(1).max(100).optional(),
  state: z.string().trim().min(1).max(100).optional(),
  address: z.string().trim().min(1).max(255).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  medicalNotes: z.string().trim().max(1000).optional(),
});

export const updateManagedDonorSchema = updateSelfDonorSchema.and(
  z.object({
    email: z.string().trim().email().toLowerCase().nullable().optional(),
  }),
);

export const listDonorsQuerySchema = paginationQuerySchema.extend({
  bloodGroup: bloodGroupSchema.optional(),
  city: z.string().trim().min(1).optional(),
  isAvailable: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  scope: z.enum(['all', 'mine']).default('all'),
  q: z.string().trim().min(1).optional(),
});

export type RegisterSelfDonorDto = z.infer<typeof registerSelfDonorSchema>;
export type UpdateSelfDonorDto = z.infer<typeof updateSelfDonorSchema>;
export type CreateManagedDonorDto = z.infer<typeof createManagedDonorSchema>;
export type UpdateManagedDonorDto = z.infer<typeof updateManagedDonorSchema>;
export type ListDonorsQuery = z.infer<typeof listDonorsQuerySchema>;
