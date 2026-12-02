import { z } from 'zod';
import { bloodGroupSchema } from '../../../common/schemas/common.schemas.js';

export const analyticsWindowQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  bloodGroup: bloodGroupSchema.optional(),
});

export type AnalyticsWindowQuery = z.infer<typeof analyticsWindowQuerySchema>;

export const expiringInventoryQuerySchema = z.object({
  withinDays: z.coerce.number().int().min(1).max(90).default(14),
});

export type ExpiringInventoryQuery = z.infer<
  typeof expiringInventoryQuerySchema
>;

export const createInventoryLotSchema = z.object({
  bloodGroup: bloodGroupSchema,
  units: z.coerce.number().int().min(1).max(5000),
  lotCode: z.string().trim().min(1).max(80).optional(),
  collectedAt: z.coerce.date().optional(),
  expiresAt: z.coerce.date(),
  notes: z.string().trim().max(500).optional(),
});

export type CreateInventoryLotDto = z.infer<typeof createInventoryLotSchema>;

export const listInventoryLotsQuerySchema = z.object({
  bloodGroup: bloodGroupSchema.optional(),
  expiringWithinDays: z.coerce.number().int().min(1).max(180).optional(),
});

export type ListInventoryLotsQuery = z.infer<
  typeof listInventoryLotsQuerySchema
>;
