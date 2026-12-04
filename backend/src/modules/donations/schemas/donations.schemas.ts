import { z } from 'zod';
import {
  bloodGroupSchema,
  idParamSchema,
  paginationQuerySchema,
} from '../../../common/schemas/common.schemas.js';

export const createDonationSchema = z.object({
  donorId: idParamSchema,
  bloodGroup: bloodGroupSchema.optional(),
  unitsDonated: z.coerce.number().int().min(1).max(5).default(1),
  donationDate: z.coerce.date().optional(),
  requestId: idParamSchema.optional(),
  campId: idParamSchema.optional(),
  notes: z.string().trim().max(500).optional(),
  verifiedByOrg: z.boolean().default(true),
});

export const updateDonationSchema = z
  .object({
    unitsDonated: z.coerce.number().int().min(1).max(5).optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    verifiedByOrg: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const listDonationsQuerySchema = paginationQuerySchema.extend({
  donorId: idParamSchema.optional(),
  bloodGroup: bloodGroupSchema.optional(),
  campId: idParamSchema.optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
});

export const logMyDonationSchema = z.object({
  bloodGroup: bloodGroupSchema.optional(),
  unitsDonated: z.coerce.number().int().min(1).max(5).default(1),
  donationDate: z.coerce.date().optional(),
  organizationName: z.string().trim().max(150).optional(),
  city: z.string().trim().max(100).optional(),
  campName: z.string().trim().max(150).optional(),
  notes: z.string().trim().max(500).optional(),
});

export type CreateDonationDto = z.infer<typeof createDonationSchema>;
export type UpdateDonationDto = z.infer<typeof updateDonationSchema>;
export type ListDonationsQuery = z.infer<typeof listDonationsQuerySchema>;
export type LogMyDonationDto = z.infer<typeof logMyDonationSchema>;
