import { z } from 'zod';
import {
  bloodGroupSchema,
  idParamSchema,
  locationSearchQuerySchema,
  paginationQuerySchema,
} from '../../../common/schemas/common.schemas.js';
import {
  BloodRequestStatus,
  DistributionStatus,
  DonorResponseStatus,
  RequestUrgency,
  ResponseStatus,
} from '../../../generated/prisma/client.js';

export const createRequestSchema = z.object({
  patientName: z.string().trim().min(2).max(120),
  bloodGroup: bloodGroupSchema,
  unitsRequired: z.number().int().min(1).max(50),
  urgency: z
    .enum([RequestUrgency.CRITICAL, RequestUrgency.HIGH, RequestUrgency.NORMAL])
    .default(RequestUrgency.HIGH),
  hospitalName: z.string().trim().max(160).optional(),
  address: z.string().trim().min(3).max(255),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  contactPhone: z.string().trim().min(6).max(30),
  notes: z.string().trim().max(1000).optional(),
  targetOrganizationId: z.string().trim().min(1).optional(),
  neededBy: z.coerce.date().optional(),
});

export const listMyRequestsQuerySchema = paginationQuerySchema.extend({
  status: z
    .enum([
      BloodRequestStatus.OPEN,
      BloodRequestStatus.ACCEPTED,
      BloodRequestStatus.PARTIALLY_FULFILLED,
      BloodRequestStatus.FULFILLED,
      BloodRequestStatus.CANCELLED,
    ])
    .optional(),
});

const booleanQueryFlag = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')
  .optional();

export const listRequestsQuerySchema = locationSearchQuerySchema.extend({
  status: z
    .enum([
      BloodRequestStatus.OPEN,
      BloodRequestStatus.ACCEPTED,
      BloodRequestStatus.PARTIALLY_FULFILLED,
      BloodRequestStatus.FULFILLED,
      BloodRequestStatus.CANCELLED,
    ])
    .optional(),
  bloodGroup: bloodGroupSchema.optional(),
  urgency: z
    .enum([RequestUrgency.CRITICAL, RequestUrgency.HIGH, RequestUrgency.NORMAL])
    .optional(),
  prioritize: booleanQueryFlag,
  assignedToMe: booleanQueryFlag,
});

export const listRoutedRequestsQuerySchema = paginationQuerySchema.extend({
  status: z
    .enum([
      DistributionStatus.NOTIFIED,
      DistributionStatus.VIEWED,
      DistributionStatus.ACCEPTED,
      DistributionStatus.DECLINED,
    ])
    .optional(),
});

export const respondToRequestSchema = z.object({
  status: z.enum([
    ResponseStatus.ACCEPTED,
    ResponseStatus.PARTIALLY_FULFILLED,
    ResponseStatus.FULFILLED,
    ResponseStatus.REJECTED,
  ]),
  unitsOffered: z.number().int().min(0).max(50).default(0),
  message: z.string().trim().max(1000).optional(),
});

export const distributeRequestSchema = z.object({
  organizationIds: z.array(idParamSchema).max(20).optional(),
  notifyDonors: z.boolean().default(true),
  radiusKm: z.coerce.number().positive().max(500).default(25),
});

export const donorRespondSchema = z.object({
  status: z.enum([
    DonorResponseStatus.ACCEPTED,
    DonorResponseStatus.DECLINED,
    DonorResponseStatus.COMPLETED,
  ]),
  message: z.string().trim().max(500).optional(),
});

export const createRequestUpdateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  message: z.string().trim().min(2).max(1000),
});

export const createRequestMessageSchema = z.object({
  message: z.string().trim().min(1).max(1000),
});

export const updateFulfilmentSchema = z.object({
  unitsFulfilled: z.number().int().min(0).max(100),
  note: z.string().trim().max(500).optional(),
});

export type CreateRequestDto = z.infer<typeof createRequestSchema>;
export type ListMyRequestsQuery = z.infer<typeof listMyRequestsQuerySchema>;
export type ListRequestsQuery = z.infer<typeof listRequestsQuerySchema>;
export type ListRoutedRequestsQuery = z.infer<typeof listRoutedRequestsQuerySchema>;
export type RespondToRequestDto = z.infer<typeof respondToRequestSchema>;
export type DistributeRequestDto = z.infer<typeof distributeRequestSchema>;
export type DonorRespondDto = z.infer<typeof donorRespondSchema>;
export type CreateRequestUpdateDto = z.infer<typeof createRequestUpdateSchema>;
export type CreateRequestMessageDto = z.infer<
  typeof createRequestMessageSchema
>;
export type UpdateFulfilmentDto = z.infer<typeof updateFulfilmentSchema>;
