import { z } from 'zod';
import {
  bloodGroupSchema,
  idParamSchema,
} from '../../../common/schemas/common.schemas.js';
import {
  CollaborationStatus,
  CollaborationType,
  ExternalSourceType,
  PartnershipStatus,
  PartnershipType,
} from '../../../generated/prisma/client.js';

export const partnershipTypeSchema = z.enum([
  PartnershipType.BLOOD_TRANSFER,
  PartnershipType.CAMP_COLLABORATION,
  PartnershipType.SUPPLY_NETWORK,
  PartnershipType.NGO_OUTREACH,
  PartnershipType.HOSPITAL_NETWORK,
  PartnershipType.GOVERNMENT_HEALTH_SYNC,
]);

export const partnershipStatusSchema = z.enum([
  PartnershipStatus.PENDING,
  PartnershipStatus.ACTIVE,
  PartnershipStatus.REJECTED,
  PartnershipStatus.ENDED,
]);

export const proposePartnershipSchema = z.object({
  receiverOrgId: idParamSchema,
  type: partnershipTypeSchema,
  notes: z.string().trim().max(500).optional(),
});

export type ProposePartnershipDto = z.infer<typeof proposePartnershipSchema>;

export const listPartnershipsQuerySchema = z.object({
  status: partnershipStatusSchema.optional(),
  type: partnershipTypeSchema.optional(),
});

export type ListPartnershipsQuery = z.infer<typeof listPartnershipsQuerySchema>;

export const respondPartnershipSchema = z.object({
  status: z.enum([
    PartnershipStatus.ACTIVE,
    PartnershipStatus.REJECTED,
    PartnershipStatus.ENDED,
  ]),
  notes: z.string().trim().max(500).optional(),
});

export type RespondPartnershipDto = z.infer<typeof respondPartnershipSchema>;

export const collaborationTypeSchema = z.enum([
  CollaborationType.BLOOD_UNIT_TRANSFER,
  CollaborationType.JOINT_CAMP,
  CollaborationType.EMERGENCY_BACKUP,
  CollaborationType.OUTREACH_SUPPORT,
]);

export const createCollaborationSchema = z.object({
  receiverOrgId: idParamSchema,
  type: collaborationTypeSchema,
  bloodGroup: bloodGroupSchema.optional(),
  unitsRequested: z.coerce.number().int().min(1).max(500).optional(),
  title: z.string().trim().min(3).max(160),
  message: z.string().trim().min(3).max(1000),
});

export type CreateCollaborationDto = z.infer<typeof createCollaborationSchema>;

export const listCollaborationsQuerySchema = z.object({
  direction: z.enum(['incoming', 'outgoing', 'all']).default('all'),
  status: z
    .enum([
      CollaborationStatus.PENDING,
      CollaborationStatus.ACCEPTED,
      CollaborationStatus.FULFILLED,
      CollaborationStatus.DECLINED,
    ])
    .optional(),
});

export type ListCollaborationsQuery = z.infer<
  typeof listCollaborationsQuerySchema
>;

export const respondCollaborationSchema = z.object({
  status: z.enum([
    CollaborationStatus.ACCEPTED,
    CollaborationStatus.FULFILLED,
    CollaborationStatus.DECLINED,
  ]),
  responseNote: z.string().trim().max(500).optional(),
});

export type RespondCollaborationDto = z.infer<
  typeof respondCollaborationSchema
>;

export const externalSourceTypeSchema = z.enum([
  ExternalSourceType.BLOOD_BANK_NETWORK,
  ExternalSourceType.HOSPITAL_SYSTEM,
  ExternalSourceType.GOVERNMENT_PORTAL,
  ExternalSourceType.NGO_REGISTRY,
]);

export const listExternalSourcesQuerySchema = z.object({
  region: z.string().trim().min(1).optional(),
  providerType: externalSourceTypeSchema.optional(),
});

export type ListExternalSourcesQuery = z.infer<
  typeof listExternalSourcesQuerySchema
>;

export const createExternalSourceSchema = z.object({
  name: z.string().trim().min(2).max(150),
  providerType: externalSourceTypeSchema,
  region: z.string().trim().min(2).max(120),
  endpointUrl: z.url().optional(),
  snapshotJson: z.record(z.string(), z.unknown()).optional(),
});

export type CreateExternalSourceDto = z.infer<
  typeof createExternalSourceSchema
>;

export const syncExternalSourceSchema = z.object({
  snapshotJson: z.record(z.string(), z.unknown()),
  syncStatus: z.string().trim().min(2).max(40).default('SYNCED'),
});

export type SyncExternalSourceDto = z.infer<typeof syncExternalSourceSchema>;
