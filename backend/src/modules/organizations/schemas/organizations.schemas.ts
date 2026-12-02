import { z } from 'zod';
import { locationSearchQuerySchema } from '../../../common/schemas/common.schemas.js';
import { OrganizationType } from '../../../generated/prisma/client.js';

const organizationTypeSchema = z.enum([
  OrganizationType.BLOOD_BANK,
  OrganizationType.HOSPITAL,
  OrganizationType.NGO,
  OrganizationType.CLINIC,
  OrganizationType.OTHER,
]);

export const updateOrganizationSchema = z
  .object({
    name: z.string().trim().min(2).max(160).optional(),
    type: organizationTypeSchema.optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    phone: z.string().trim().min(6).max(30).optional(),
    email: z.string().trim().email().toLowerCase().optional(),
    address: z.string().trim().min(3).max(255).optional(),
    city: z.string().trim().min(1).max(100).optional(),
    state: z.string().trim().min(1).max(100).optional(),
    postalCode: z.string().trim().max(20).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    licenseNumber: z.string().trim().max(100).nullable().optional(),
    operatingHours: z.string().trim().max(160).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const discoverOrganizationsQuerySchema = locationSearchQuerySchema.extend({
  type: organizationTypeSchema.optional(),
  q: z.string().trim().min(1).optional(),
});

export const submitVerificationSchema = z.object({
  verificationNotes: z.string().trim().min(3).max(1000),
});

export type UpdateOrganizationDto = z.infer<typeof updateOrganizationSchema>;
export type SubmitVerificationDto = z.infer<typeof submitVerificationSchema>;
export type DiscoverOrganizationsQuery = z.infer<
  typeof discoverOrganizationsQuerySchema
>;

export const operationalReportQuerySchema = z.object({
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
});

export type OperationalReportQuery = z.infer<
  typeof operationalReportQuerySchema
>;
