import type {
  BloodInventoryItem,
  OrganizationDashboard,
  OrganizationProfile,
  UpdateOrganizationInput,
} from "@/domain/types";
import { redhopeApi } from "@/store/api/redhope-api";

export const dashboardApi = redhopeApi.injectEndpoints({
  endpoints: (builder) => ({
    getDashboard: builder.query<OrganizationDashboard, void>({
      query: () => ({ url: "/api/v1/organizations/me/dashboard" }),
      providesTags: ["Dashboard"],
    }),
    getMyOrganization: builder.query<
      OrganizationProfile & { inventories: BloodInventoryItem[] },
      void
    >({
      query: () => ({ url: "/api/v1/organizations/me" }),
      providesTags: ["Organization"],
    }),
    updateMyOrganization: builder.mutation<
      OrganizationProfile,
      UpdateOrganizationInput
    >({
      query: (patch) => ({
        url: "/api/v1/organizations/me",
        method: "PATCH",
        body: patch,
      }),
      invalidatesTags: ["Organization", "Dashboard", "Auth"],
    }),
    submitVerification: builder.mutation<
      OrganizationProfile,
      { verificationNotes: string }
    >({
      query: (body) => ({
        url: "/api/v1/organizations/me/verification",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Organization", "Dashboard", "Auth"],
    }),
  }),
});

export const {
  useGetDashboardQuery,
  useGetMyOrganizationQuery,
  useUpdateMyOrganizationMutation,
  useSubmitVerificationMutation,
} = dashboardApi;
