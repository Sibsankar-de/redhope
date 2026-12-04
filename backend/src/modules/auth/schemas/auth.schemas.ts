import { z } from 'zod';
import { Gender, OrganizationType } from '../../../generated/prisma/client.js';

export const genderSchema = z.enum([
  Gender.MALE,
  Gender.FEMALE,
  Gender.OTHER,
  Gender.PREFER_NOT_TO_SAY,
]);

export const registerUserSchema = z.object({
  email: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().email().toLowerCase().optional(),
  ),
  password: z.string().min(8).max(128),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  age: z.coerce.number().int().min(13).max(120).optional(),
  gender: genderSchema.optional(),
  city: z.string().trim().min(1).max(100).optional(),
  district: z.string().trim().min(1).max(100).optional(),
  state: z.string().trim().min(1).max(100).optional(),
  pincode: z.string().trim().min(3).max(20).optional(),
  address: z.string().trim().min(1).max(255).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(1).max(120).optional(),
    email: z.string().trim().email().toLowerCase().optional(),
    phone: z.string().trim().min(6).max(30).optional(),
    password: z.string().min(1).max(128),
  })
  .refine((d) => Boolean(d.identifier || d.email || d.phone), {
    message: 'Email or phone number is required',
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
