import { z } from 'zod';
import { paginationQuerySchema } from '../../../common/schemas/common.schemas.js';
import {
  OrganizationType,
  UserRole,
  VerificationStatus,
} from '../../../generated/prisma/client.js';

export const listOrganizationsAdminQuerySchema = paginationQuerySchema.extend({
  verificationStatus: z
    .enum([
      VerificationStatus.PENDING,
      VerificationStatus.VERIFIED,
      VerificationStatus.REJECTED,
      VerificationStatus.SUSPENDED,
    ])
    .optional(),
  type: z
    .enum([
      OrganizationType.BLOOD_BANK,
      OrganizationType.HOSPITAL,
      OrganizationType.NGO,
      OrganizationType.CLINIC,
      OrganizationType.OTHER,
    ])
    .optional(),
  q: z.string().trim().min(1).optional(),
});

export const verifyOrganizationSchema = z.object({
  status: z.enum([
    VerificationStatus.VERIFIED,
    VerificationStatus.REJECTED,
    VerificationStatus.SUSPENDED,
  ]),
  verificationNotes: z.string().trim().max(1000).optional(),
});

export const listUsersAdminQuerySchema = paginationQuerySchema.extend({
  role: z
    .enum([UserRole.USER, UserRole.ORGANIZATION, UserRole.ADMIN])
    .optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  q: z.string().trim().min(1).optional(),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export type ListOrganizationsAdminQuery = z.infer<
  typeof listOrganizationsAdminQuerySchema
>;
export type VerifyOrganizationDto = z.infer<typeof verifyOrganizationSchema>;
export type ListUsersAdminQuery = z.infer<typeof listUsersAdminQuerySchema>;
export type UpdateUserStatusDto = z.infer<typeof updateUserStatusSchema>;
