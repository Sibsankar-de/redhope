import { z } from 'zod';
import {
  bloodGroupSchema,
  coordinatesSchema,
  idParamSchema,
  locationSearchQuerySchema,
  paginationQuerySchema,
} from '../../../common/schemas/common.schemas.js';
import {
  CampRegistrationStatus,
  CampStatus,
} from '../../../generated/prisma/client.js';

export const campStatusSchema = z.enum([
  CampStatus.UPCOMING,
  CampStatus.ONGOING,
  CampStatus.COMPLETED,
  CampStatus.CANCELLED,
]);

export const campRegistrationStatusSchema = z.enum([
  CampRegistrationStatus.REGISTERED,
  CampRegistrationStatus.CHECKED_IN,
  CampRegistrationStatus.DONATED,
  CampRegistrationStatus.CANCELLED,
  CampRegistrationStatus.NO_SHOW,
]);

export const createCampSchema = coordinatesSchema
  .extend({
    title: z.string().trim().min(3).max(150),
    description: z.string().trim().max(1000).optional(),
    venueName: z.string().trim().min(2).max(150),
    address: z.string().trim().min(4).max(250),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(80),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    capacity: z.coerce.number().int().positive().max(10000).optional(),
    contactPhone: z.string().trim().min(7).max(20).optional(),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'endTime must be after startTime',
  });

export const updateCampSchema = coordinatesSchema
  .extend({
    title: z.string().trim().min(3).max(150).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    venueName: z.string().trim().min(2).max(150).optional(),
    address: z.string().trim().min(4).max(250).optional(),
    city: z.string().trim().min(2).max(80).optional(),
    state: z.string().trim().min(2).max(80).optional(),
    startTime: z.coerce.date().optional(),
    endTime: z.coerce.date().optional(),
    capacity: z.coerce.number().int().positive().max(10000).nullable().optional(),
    status: campStatusSchema.optional(),
    contactPhone: z.string().trim().min(7).max(20).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const listCampsQuerySchema = locationSearchQuerySchema.extend({
  status: campStatusSchema.optional(),
  organizationId: idParamSchema.optional(),
  q: z.string().trim().min(1).optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
});

export const registerCampSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  bloodGroup: bloodGroupSchema.optional(),
  notes: z.string().trim().max(300).optional(),
});

export const listCampRegistrationsQuerySchema = paginationQuerySchema.extend({
  status: campRegistrationStatusSchema.optional(),
});

export const updateCampRegistrationSchema = z.object({
  status: campRegistrationStatusSchema,
  notes: z.string().trim().max(300).optional(),
});

export type CreateCampDto = z.infer<typeof createCampSchema>;
export type UpdateCampDto = z.infer<typeof updateCampSchema>;
export type ListCampsQuery = z.infer<typeof listCampsQuerySchema>;
export type RegisterCampDto = z.infer<typeof registerCampSchema>;
export type ListCampRegistrationsQuery = z.infer<
  typeof listCampRegistrationsQuerySchema
>;
export type UpdateCampRegistrationDto = z.infer<
  typeof updateCampRegistrationSchema
>;
