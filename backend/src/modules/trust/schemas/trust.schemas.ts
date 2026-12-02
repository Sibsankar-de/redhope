import { z } from 'zod';
import { idParamSchema } from '../../../common/schemas/common.schemas.js';
import {
  AbuseReportReason,
  FeedbackCategory,
  FeedbackStatus,
  ReportResolutionStatus,
  ReportTargetType,
  VerificationTier,
} from '../../../generated/prisma/client.js';

export const createAbuseReportSchema = z.object({
  targetType: z.enum([
    ReportTargetType.BLOOD_REQUEST,
    ReportTargetType.ORGANIZATION,
  ]),
  targetId: idParamSchema,
  reason: z.enum([
    AbuseReportReason.FAKE_REQUEST,
    AbuseReportReason.SPAM,
    AbuseReportReason.HARASSMENT,
    AbuseReportReason.INCORRECT_INVENTORY,
    AbuseReportReason.IMPERSONATION,
    AbuseReportReason.OTHER,
  ]),
  details: z.string().trim().min(5).max(1000),
});

export type CreateAbuseReportDto = z.infer<typeof createAbuseReportSchema>;

export const listAbuseReportsQuerySchema = z.object({
  status: z
    .enum([
      ReportResolutionStatus.OPEN,
      ReportResolutionStatus.UNDER_REVIEW,
      ReportResolutionStatus.RESOLVED,
      ReportResolutionStatus.DISMISSED,
    ])
    .optional(),
  targetType: z
    .enum([ReportTargetType.BLOOD_REQUEST, ReportTargetType.ORGANIZATION])
    .optional(),
});

export type ListAbuseReportsQuery = z.infer<typeof listAbuseReportsQuerySchema>;

export const resolveAbuseReportSchema = z.object({
  status: z.enum([
    ReportResolutionStatus.UNDER_REVIEW,
    ReportResolutionStatus.RESOLVED,
    ReportResolutionStatus.DISMISSED,
  ]),
  resolutionNote: z.string().trim().max(500).optional(),
  flagTarget: z.boolean().default(false),
});

export type ResolveAbuseReportDto = z.infer<typeof resolveAbuseReportSchema>;

export const verifyRequestSchema = z.object({
  verified: z.boolean().default(true),
});

export type VerifyRequestDto = z.infer<typeof verifyRequestSchema>;

export const createFeedbackSchema = z.object({
  organizationId: idParamSchema.optional(),
  category: z.enum([
    FeedbackCategory.ORGANIZATION,
    FeedbackCategory.CAMP,
    FeedbackCategory.REQUEST_EXPERIENCE,
    FeedbackCategory.PLATFORM,
    FeedbackCategory.ACCESSIBILITY,
  ]),
  referenceId: idParamSchema.optional(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(1000),
});

export type CreateFeedbackDto = z.infer<typeof createFeedbackSchema>;

export const listFeedbackQuerySchema = z.object({
  organizationId: idParamSchema.optional(),
  category: z
    .enum([
      FeedbackCategory.ORGANIZATION,
      FeedbackCategory.CAMP,
      FeedbackCategory.REQUEST_EXPERIENCE,
      FeedbackCategory.PLATFORM,
      FeedbackCategory.ACCESSIBILITY,
    ])
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type ListFeedbackQuery = z.infer<typeof listFeedbackQuerySchema>;

export const updateFeedbackStatusSchema = z.object({
  status: z.enum([
    FeedbackStatus.PUBLISHED,
    FeedbackStatus.UNDER_REVIEW,
    FeedbackStatus.HIDDEN,
  ]),
});

export type UpdateFeedbackStatusDto = z.infer<
  typeof updateFeedbackStatusSchema
>;

export const updateOrganizationTierSchema = z.object({
  verificationTier: z.enum([
    VerificationTier.BASIC,
    VerificationTier.LICENSE_VERIFIED,
    VerificationTier.GOVT_PARTNER,
    VerificationTier.TRUSTED_NETWORK,
  ]),
  verificationNotes: z.string().trim().max(500).optional(),
});

export type UpdateOrganizationTierDto = z.infer<
  typeof updateOrganizationTierSchema
>;
