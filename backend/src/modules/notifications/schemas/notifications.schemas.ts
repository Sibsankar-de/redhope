import { z } from 'zod';
import { paginationQuerySchema } from '../../../common/schemas/common.schemas.js';

export const listNotificationsQuerySchema = paginationQuerySchema.extend({
  unreadOnly: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});

export type ListNotificationsQuery = z.infer<
  typeof listNotificationsQuerySchema
>;

export const updateNotificationPreferencesSchema = z
  .object({
    requestAlerts: z.boolean().optional(),
    requestUpdates: z.boolean().optional(),
    campReminders: z.boolean().optional(),
    donationReminders: z.boolean().optional(),
    campaignUpdates: z.boolean().optional(),
    quietHoursStart: z.number().int().min(0).max(23).nullable().optional(),
    quietHoursEnd: z.number().int().min(0).max(23).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one preference field must be provided',
  });

export type UpdateNotificationPreferencesDto = z.infer<
  typeof updateNotificationPreferencesSchema
>;
