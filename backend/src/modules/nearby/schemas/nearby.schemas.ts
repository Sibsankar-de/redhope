import { z } from 'zod';
import { bloodGroupSchema } from '../../../common/schemas/common.schemas.js';
import { OrganizationType } from '../../../generated/prisma/client.js';

export const NEARBY_MAX_RADIUS_KM = 200;
export const NEARBY_MAX_LIMIT = 50;

export const organizationTypeSchema = z.enum([
  OrganizationType.BLOOD_BANK,
  OrganizationType.HOSPITAL,
  OrganizationType.NGO,
  OrganizationType.CLINIC,
  OrganizationType.OTHER,
]);

const nearbyLocationQuerySchema = z
  .object({
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
    city: z.string().trim().min(1).max(100).optional(),
    radiusKm: z.coerce.number().positive().max(NEARBY_MAX_RADIUS_KM).default(25),
    limit: z.coerce.number().int().min(1).max(NEARBY_MAX_LIMIT).default(10),
  })
  .refine((q) => (q.lat === undefined) === (q.lng === undefined), {
    message: 'lat and lng must be provided together',
  })
  .refine((q) => q.lat !== undefined || q.city !== undefined, {
    message: 'Provide coordinates (lat & lng) or a city',
  });

export const nearbyBloodBanksQuerySchema = nearbyLocationQuerySchema.and(
  z.object({
    bloodGroup: bloodGroupSchema.optional(),
    minUnits: z.coerce.number().int().min(1).max(1000).default(1),
    type: organizationTypeSchema.optional(),
  }),
);

export const nearbyCampsQuerySchema = nearbyLocationQuerySchema.and(
  z.object({
    withinDays: z.coerce.number().int().min(1).max(365).optional(),
  }),
);

export const nearbyCampaignsQuerySchema = nearbyLocationQuerySchema.and(
  z.object({
    bloodGroup: bloodGroupSchema.optional(),
  }),
);

export type NearbyLocationQuery = z.infer<typeof nearbyLocationQuerySchema>;
export type NearbyBloodBanksQuery = z.infer<typeof nearbyBloodBanksQuerySchema>;
export type NearbyCampsQuery = z.infer<typeof nearbyCampsQuerySchema>;
export type NearbyCampaignsQuery = z.infer<typeof nearbyCampaignsQuerySchema>;
