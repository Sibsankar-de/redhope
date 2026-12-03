import type {
  Campaign,
  CampaignStatus,
  CampStatus,
  CreateCampaignInput,
  CreateCampInput,
  CreateStaffInput,
  DonationCamp,
  PaginatedResponse,
  PermissionKey,
  RolePermissionMatrix,
  StaffMember,
  StaffRole,
} from "@/domain/types";
import {
  campRepository,
  campaignRepository,
  staffRepository,
} from "@/lib/api/repositories";
import { runRepositoryQuery } from "@/store/api/base-query";
import { redhopeApi } from "@/store/api/redhope-api";

export const communityApi = redhopeApi.injectEndpoints({
  endpoints: (builder) => ({
    listCamps: builder.query<
      PaginatedResponse<DonationCamp>,
      { status?: CampStatus; q?: string } | void
    >({
      queryFn: (params) =>
        runRepositoryQuery(() => campRepository.listCamps(params ?? undefined)),
      providesTags: ["Camps"],
    }),
    createCamp: builder.mutation<DonationCamp, CreateCampInput>({
      queryFn: (input) =>
        runRepositoryQuery(() => campRepository.createCamp(input)),
      invalidatesTags: ["Camps"],
    }),
    updateCampStatus: builder.mutation<
      DonationCamp,
      { id: string; status: CampStatus }
    >({
      queryFn: ({ id, status }) =>
        runRepositoryQuery(() => campRepository.updateCamp(id, { status })),
      invalidatesTags: ["Camps"],
    }),
    listCampaigns: builder.query<
      PaginatedResponse<Campaign>,
      { status?: CampaignStatus } | void
    >({
      queryFn: (params) =>
        runRepositoryQuery(() =>
          campaignRepository.listCampaigns(params ?? undefined),
        ),
      providesTags: ["Campaigns"],
    }),
    createCampaign: builder.mutation<Campaign, CreateCampaignInput>({
      queryFn: (input) =>
        runRepositoryQuery(() => campaignRepository.createCampaign(input)),
      invalidatesTags: ["Campaigns"],
    }),
    updateCampaignStatus: builder.mutation<
      Campaign,
      { id: string; status: CampaignStatus }
    >({
      queryFn: ({ id, status }) =>
        runRepositoryQuery(() =>
          campaignRepository.updateCampaign(id, { status }),
        ),
      invalidatesTags: ["Campaigns"],
    }),
    listStaff: builder.query<StaffMember[], void>({
      queryFn: () => runRepositoryQuery(() => staffRepository.listStaff()),
      providesTags: ["Staff"],
    }),
    inviteStaff: builder.mutation<StaffMember, CreateStaffInput>({
      queryFn: (input) =>
        runRepositoryQuery(() => staffRepository.inviteStaff(input)),
      invalidatesTags: ["Staff"],
    }),
    updateStaff: builder.mutation<
      StaffMember,
      { id: string; patch: Partial<Pick<StaffMember, "role" | "isActive">> }
    >({
      queryFn: ({ id, patch }) =>
        runRepositoryQuery(() => staffRepository.updateStaff(id, patch)),
      invalidatesTags: ["Staff"],
    }),
    getRolePermissions: builder.query<RolePermissionMatrix, void>({
      queryFn: () =>
        runRepositoryQuery(() => staffRepository.getRolePermissions()),
      providesTags: ["Staff"],
    }),
    updateRolePermissions: builder.mutation<
      RolePermissionMatrix,
      { role: StaffRole; permissions: PermissionKey[] }
    >({
      queryFn: ({ role, permissions }) =>
        runRepositoryQuery(() =>
          staffRepository.updateRolePermissions(role, permissions),
        ),
      invalidatesTags: ["Staff"],
    }),
  }),
});

export const {
  useListCampsQuery,
  useCreateCampMutation,
  useUpdateCampStatusMutation,
  useListCampaignsQuery,
  useCreateCampaignMutation,
  useUpdateCampaignStatusMutation,
  useListStaffQuery,
  useInviteStaffMutation,
  useUpdateStaffMutation,
  useGetRolePermissionsQuery,
  useUpdateRolePermissionsMutation,
} = communityApi;
