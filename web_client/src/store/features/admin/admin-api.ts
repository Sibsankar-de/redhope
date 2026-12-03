import type {
  AuthUser,
  OrganizationProfile,
  PaginatedResponse,
  VerificationStatus,
} from "@/domain/types";
import { redhopeApi } from "@/store/api/redhope-api";

export const adminApi = redhopeApi.injectEndpoints({
  endpoints: (builder) => ({
    listAdminOrganizations: builder.query<
      PaginatedResponse<OrganizationProfile>,
      void
    >({
      query: () => ({ url: "/api/v1/admin/organizations?limit=50" }),
      providesTags: ["Admin"],
    }),
    listAdminUsers: builder.query<PaginatedResponse<AuthUser>, void>({
      query: () => ({ url: "/api/v1/admin/users?limit=50" }),
      providesTags: ["Admin"],
    }),
    verifyOrganization: builder.mutation<
      OrganizationProfile,
      {
        organizationId: string;
        status: Exclude<VerificationStatus, "PENDING">;
        verificationNotes?: string;
      }
    >({
      query: ({ organizationId, status, verificationNotes }) => ({
        url: `/api/v1/admin/organizations/${organizationId}/verify`,
        method: "PATCH",
        body: { status, verificationNotes },
      }),
      invalidatesTags: ["Admin", "Organization", "Dashboard"],
    }),
    updateAdminUserStatus: builder.mutation<
      AuthUser,
      { userId: string; isActive: boolean }
    >({
      query: ({ userId, isActive }) => ({
        url: `/api/v1/admin/users/${userId}/status`,
        method: "PATCH",
        body: { isActive },
      }),
      invalidatesTags: ["Admin"],
    }),
  }),
});

export const {
  useListAdminOrganizationsQuery,
  useListAdminUsersQuery,
  useVerifyOrganizationMutation,
  useUpdateAdminUserStatusMutation,
} = adminApi;
