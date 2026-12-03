import type {
  AiInsightsResponse,
  AiMessage,
  EcosystemPartner,
  InterOrgCollaboration,
  OrganizationAnalyticsReport,
  VerificationChecklistItem,
} from "@/domain/types";
import {
  aiAssistantRepository,
  analyticsRepository,
  ecosystemRepository,
  trustRepository,
} from "@/lib/api/repositories";
import { runRepositoryQuery } from "@/store/api/base-query";
import { redhopeApi } from "@/store/api/redhope-api";

export const intelligenceApi = redhopeApi.injectEndpoints({
  endpoints: (builder) => ({
    getAnalyticsReport: builder.query<OrganizationAnalyticsReport, void>({
      queryFn: () =>
        runRepositoryQuery(() => analyticsRepository.getOrganizationAnalytics()),
      providesTags: ["Analytics"],
    }),
    listPartners: builder.query<EcosystemPartner[], void>({
      queryFn: () =>
        runRepositoryQuery(() => ecosystemRepository.listPartners()),
      providesTags: ["Ecosystem"],
    }),
    listCollaborations: builder.query<InterOrgCollaboration[], void>({
      queryFn: () =>
        runRepositoryQuery(() => ecosystemRepository.listCollaborations()),
      providesTags: ["Ecosystem"],
    }),
    listVerificationChecklist: builder.query<VerificationChecklistItem[], void>({
      queryFn: () =>
        runRepositoryQuery(() => trustRepository.listVerificationChecklist()),
      providesTags: ["Trust"],
    }),
    getAiInsights: builder.query<AiInsightsResponse, void>({
      queryFn: () =>
        runRepositoryQuery(() =>
          aiAssistantRepository.getOperationalInsights(),
        ),
      providesTags: ["Ai"],
    }),
    getAiHistory: builder.query<AiMessage[], void>({
      queryFn: () =>
        runRepositoryQuery(() =>
          aiAssistantRepository.getConversationHistory(),
        ),
      providesTags: ["Ai"],
    }),
  }),
});

export const {
  useGetAnalyticsReportQuery,
  useListPartnersQuery,
  useListCollaborationsQuery,
  useListVerificationChecklistQuery,
  useGetAiInsightsQuery,
  useGetAiHistoryQuery,
} = intelligenceApi;
