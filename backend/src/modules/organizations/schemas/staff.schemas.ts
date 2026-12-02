import { z } from 'zod';
import { OrganizationStaffRole } from '../../../generated/prisma/client.js';

export const assignableStaffRoleSchema = z.enum([
  OrganizationStaffRole.ADMIN,
  OrganizationStaffRole.COORDINATOR,
  OrganizationStaffRole.INVENTORY_MANAGER,
  OrganizationStaffRole.STAFF,
]);

export const addStaffSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  password: z.string().min(8).max(128).optional(),
  role: assignableStaffRoleSchema.default(OrganizationStaffRole.STAFF),
});

export const updateStaffSchema = z
  .object({
    role: assignableStaffRoleSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => data.role !== undefined || data.isActive !== undefined, {
    message: 'At least one field must be provided',
  });

export type AddStaffDto = z.infer<typeof addStaffSchema>;
export type UpdateStaffDto = z.infer<typeof updateStaffSchema>;
