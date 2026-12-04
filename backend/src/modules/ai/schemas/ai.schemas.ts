import { z } from 'zod';
import {
  bloodGroupSchema,
  paginationQuerySchema,
} from '../../../common/schemas/common.schemas.js';
import { RequestUrgency } from '../../../generated/prisma/client.js';

export const languageSchema = z
  .string()
  .trim()
  .min(2)
  .max(10)
  .transform((val) => val.toLowerCase().slice(0, 2))
  .default('en');

export const chatUserContextSchema = z.object({
  name: z.string().trim().max(120).optional(),
  age: z.coerce.number().int().min(1).max(120).optional(),
  gender: z.string().trim().max(40).optional(),
  bloodGroup: z.string().trim().max(20).optional(),
  city: z.string().trim().max(100).optional(),
  district: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  isDonorAvailable: z.boolean().optional(),
  daysUntilEligible: z.coerce.number().int().min(0).optional(),
  currentScreen: z.string().trim().max(60).optional(),
});

export const chatSchema = z.object({
  conversationId: z.string().trim().min(1).optional(),
  message: z.string().trim().min(1).max(2000),
  language: languageSchema.optional(),
  city: z.string().trim().min(1).max(100).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  userContext: chatUserContextSchema.optional(),
});

export type ChatDto = z.infer<typeof chatSchema>;

export const faqQuerySchema = z.object({
  question: z.string().trim().min(1).max(1000),
  language: languageSchema.optional(),
});

export type FaqQueryDto = z.infer<typeof faqQuerySchema>;

export const naturalSearchSchema = z.object({
  query: z.string().trim().min(1).max(500),
  target: z.enum(['ALL', 'BLOOD', 'ORGANIZATION', 'CAMP']).default('ALL'),
  language: languageSchema.optional(),
  city: z.string().trim().min(1).max(100).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().positive().max(1000).default(25),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type NaturalSearchDto = z.infer<typeof naturalSearchSchema>;

export const extractRequestSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  language: languageSchema.optional(),
});

export type ExtractRequestDto = z.infer<typeof extractRequestSchema>;

export const requestOverridesSchema = z
  .object({
    patientName: z.string().trim().min(2).max(120).optional(),
    bloodGroup: bloodGroupSchema.optional(),
    unitsRequired: z.number().int().min(1).max(50).optional(),
    urgency: z
      .enum([
        RequestUrgency.CRITICAL,
        RequestUrgency.HIGH,
        RequestUrgency.NORMAL,
      ])
      .optional(),
    hospitalName: z.string().trim().max(160).optional(),
    address: z.string().trim().min(3).max(255).optional(),
    city: z.string().trim().min(1).max(100).optional(),
    state: z.string().trim().min(1).max(100).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    contactPhone: z.string().trim().min(6).max(30).optional(),
    notes: z.string().trim().max(1000).optional(),
    targetOrganizationId: z.string().trim().min(1).optional(),
  })
  .optional();

export const conversationalCreateRequestSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  language: languageSchema.optional(),
  confirm: z.boolean().default(true),
  overrides: requestOverridesSchema,
});

export type ConversationalCreateRequestDto = z.infer<
  typeof conversationalCreateRequestSchema
>;

export const campRecommendationsQuerySchema = z.object({
  city: z.string().trim().min(1).max(100).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().positive().max(1000).default(50),
  limit: z.coerce.number().int().min(1).max(30).default(10),
  language: languageSchema.optional(),
});

export type CampRecommendationsQuery = z.infer<
  typeof campRecommendationsQuerySchema
>;

export const orgQuerySchema = z.object({
  query: z.string().trim().min(1).max(2000),
  conversationId: z.string().trim().min(1).optional(),
  language: languageSchema.optional(),
});

export type OrgQueryDto = z.infer<typeof orgQuerySchema>;

export const orgChatSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  conversationId: z.string().trim().min(1).optional(),
  language: languageSchema.optional(),
});

export type OrgChatDto = z.infer<typeof orgChatSchema>;

export const listConversationsQuerySchema = paginationQuerySchema;
export type ListConversationsQuery = z.infer<
  typeof listConversationsQuerySchema
>;
