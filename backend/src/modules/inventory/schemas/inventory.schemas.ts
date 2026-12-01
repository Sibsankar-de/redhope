import { z } from 'zod';
import {
  bloodGroupSchema,
  locationSearchQuerySchema,
  paginationQuerySchema,
} from '../../../common/schemas/common.schemas.js';
import { AvailabilityStatus } from '../../../generated/prisma/client.js';

export const updateInventorySchema = z.object({
  unitsAvailable: z.number().int().min(0).max(100000),
  status: z
    .enum([
      AvailabilityStatus.AVAILABLE,
      AvailabilityStatus.LOW,
      AvailabilityStatus.CRITICAL,
      AvailabilityStatus.OUT_OF_STOCK,
    ])
    .optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  reason: z.string().trim().max(255).optional(),
});

export const listInventoryHistoryQuerySchema = paginationQuerySchema.extend({
  bloodGroup: bloodGroupSchema.optional(),
});

export const searchBloodQuerySchema = locationSearchQuerySchema.extend({
  bloodGroup: bloodGroupSchema.optional(),
  minUnits: z.coerce.number().int().min(0).default(1),
  includeOutOfStock: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .default(false),
});

export type UpdateInventoryDto = z.infer<typeof updateInventorySchema>;
export type ListInventoryHistoryQuery = z.infer<
  typeof listInventoryHistoryQuerySchema
>;
export type SearchBloodQuery = z.infer<typeof searchBloodQuerySchema>;
