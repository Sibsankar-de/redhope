import { z } from 'zod';
import {
  bloodGroupSchema,
  idParamSchema,
} from '../../../common/schemas/common.schemas.js';
import { VolunteerStatus } from '../../../generated/prisma/client.js';

export const applyVolunteerSchema = z.object({
  organizationId: idParamSchema.optional(),
  campaignId: idParamSchema.optional(),
  campId: idParamSchema.optional(),
  role: z.string().trim().min(2).max(80),
  availability: z.string().trim().max(160).optional(),
  languages: z.array(z.string().trim().min(2).max(16)).max(10).optional(),
  isRuralOutreach: z.boolean().default(false),
  notes: z.string().trim().max(500).optional(),
});

export type ApplyVolunteerDto = z.infer<typeof applyVolunteerSchema>;

export const updateVolunteerStatusSchema = z.object({
  status: z.enum([
    VolunteerStatus.APPROVED,
    VolunteerStatus.ACTIVE,
    VolunteerStatus.COMPLETED,
    VolunteerStatus.DECLINED,
  ]),
  hoursLogged: z.coerce.number().int().min(0).max(1000).optional(),
  notes: z.string().trim().max(500).optional(),
});

export type UpdateVolunteerStatusDto = z.infer<
  typeof updateVolunteerStatusSchema
>;

export const recognizedDonorsQuerySchema = z.object({
  city: z.string().trim().min(1).optional(),
  bloodGroup: bloodGroupSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type RecognizedDonorsQuery = z.infer<typeof recognizedDonorsQuerySchema>;

export const verifyDonorSchema = z.object({
  verified: z.boolean().default(true),
});

export type VerifyDonorDto = z.infer<typeof verifyDonorSchema>;

export const outreachQuerySchema = z.object({
  city: z.string().trim().min(1).optional(),
  region: z.string().trim().min(1).optional(),
  language: z.string().trim().min(2).max(16).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type OutreachQuery = z.infer<typeof outreachQuerySchema>;
