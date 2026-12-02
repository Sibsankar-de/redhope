import { z } from 'zod';
import {
  bloodGroupSchema,
  idParamSchema,
  paginationQuerySchema,
} from '../../../common/schemas/common.schemas.js';
import { CampaignStatus } from '../../../generated/prisma/client.js';

export const campaignStatusSchema = z.enum([
  CampaignStatus.DRAFT,
  CampaignStatus.ACTIVE,
  CampaignStatus.COMPLETED,
  CampaignStatus.CANCELLED,
]);

export const createCampaignSchema = z
  .object({
    title: z.string().trim().min(3).max(150),
    description: z.string().trim().min(10).max(2000),
    goalUnits: z.coerce.number().int().positive().max(100000).optional(),
    targetBloodGroup: bloodGroupSchema.optional(),
    city: z.string().trim().min(2).max(80).optional(),
    state: z.string().trim().min(2).max(80).optional(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    status: campaignStatusSchema.default(CampaignStatus.ACTIVE),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'endDate must be after startDate',
  });

export const updateCampaignSchema = z
  .object({
    title: z.string().trim().min(3).max(150).optional(),
    description: z.string().trim().min(10).max(2000).optional(),
    goalUnits: z.coerce
      .number()
      .int()
      .positive()
      .max(100000)
      .nullable()
      .optional(),
    collectedUnits: z.coerce.number().int().min(0).max(100000).optional(),
    targetBloodGroup: bloodGroupSchema.nullable().optional(),
    city: z.string().trim().min(2).max(80).nullable().optional(),
    state: z.string().trim().min(2).max(80).nullable().optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    status: campaignStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const listCampaignsQuerySchema = paginationQuerySchema.extend({
  status: campaignStatusSchema.optional(),
  organizationId: idParamSchema.optional(),
  targetBloodGroup: bloodGroupSchema.optional(),
  city: z.string().trim().min(1).optional(),
  q: z.string().trim().min(1).optional(),
});

export type CreateCampaignDto = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignDto = z.infer<typeof updateCampaignSchema>;
export type ListCampaignsQuery = z.infer<typeof listCampaignsQuerySchema>;
