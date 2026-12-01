import { z } from 'zod';
import { OrganizationType } from '../../../generated/prisma/client.js';

export const registerUserSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30).optional(),
  city: z.string().trim().min(1).max(100).optional(),
  state: z.string().trim().min(1).max(100).optional(),
  address: z.string().trim().min(1).max(255).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1).max(128),
});

export const registerOrganizationSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30).optional(),
  organizationName: z.string().trim().min(2).max(160),
  type: z
    .enum([
      OrganizationType.BLOOD_BANK,
      OrganizationType.HOSPITAL,
      OrganizationType.NGO,
      OrganizationType.CLINIC,
      OrganizationType.OTHER,
    ])
    .default(OrganizationType.BLOOD_BANK),
  description: z.string().trim().max(1000).optional(),
  orgPhone: z.string().trim().min(6).max(30),
  orgEmail: z.string().trim().email().toLowerCase(),
  address: z.string().trim().min(3).max(255),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  postalCode: z.string().trim().max(20).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  licenseNumber: z.string().trim().max(100).optional(),
  operatingHours: z.string().trim().max(160).optional(),
});

export type RegisterUserDto = z.infer<typeof registerUserSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
export type RegisterOrganizationDto = z.infer<
  typeof registerOrganizationSchema
>;
