import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  BloodGroup,
  CreateDonationRecordInput,
  CreateDonorInput,
  DonationRecord,
  Donor,
  PaginatedResponse,
} from "@/domain/types";
import { donationRecordRepository } from "@/lib/api/repositories";
import { runRepositoryQuery } from "@/store/api/base-query";
import { redhopeApi } from "@/store/api/redhope-api";

export type DonorActivityFilter =
  | "ALL"
  | "ELIGIBLE"
  | "AVAILABLE"
  | "COOLDOWN";

export interface DonorsUiState {
  query: string;
  groupFilter: string;
  activityFilter: DonorActivityFilter;
}

const initialState: DonorsUiState = {
  query: "",
  groupFilter: "ALL",
  activityFilter: "ALL",
};

export const donorsSlice = createSlice({
  name: "donors",
  initialState,
  reducers: {
    setDonorQuery(state, action: PayloadAction<string>) {
      state.query = action.payload;
    },
    setDonorGroupFilter(state, action: PayloadAction<string>) {
      state.groupFilter = action.payload;
    },
    setDonorActivityFilter(state, action: PayloadAction<DonorActivityFilter>) {
      state.activityFilter = action.payload;
    },
  },
});

export const { setDonorQuery, setDonorGroupFilter, setDonorActivityFilter } =
  donorsSlice.actions;

export const donorsApi = redhopeApi.injectEndpoints({
  endpoints: (builder) => ({
    listDonors: builder.query<
      PaginatedResponse<Donor>,
      { bloodGroup?: string; q?: string; scope?: "managed" | "all" } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams({
          scope: params?.scope ?? "all",
          limit: "50",
        });
        if (params?.bloodGroup) qs.set("bloodGroup", params.bloodGroup);
        if (params?.q) qs.set("q", params.q);
        return { url: `/api/v1/donors?${qs}` };
      },
      providesTags: ["Donors"],
    }),
    createDonor: builder.mutation<Donor, CreateDonorInput>({
      query: (input) => ({
        url: "/api/v1/donors",
        method: "POST",
        body: input,
      }),
      invalidatesTags: ["Donors", "Dashboard"],
    }),
    updateDonorAvailability: builder.mutation<
      Donor,
      { id: string; isAvailable: boolean }
    >({
      query: ({ id, isAvailable }) => ({
        url: `/api/v1/donors/${id}`,
        method: "PATCH",
        body: { isAvailable },
      }),
      invalidatesTags: ["Donors"],
    }),
    listDonations: builder.query<
      PaginatedResponse<DonationRecord>,
      { bloodGroup?: BloodGroup; q?: string } | void
    >({
      queryFn: (params) =>
        runRepositoryQuery(() =>
          donationRecordRepository.listDonations(params ?? undefined),
        ),
      providesTags: ["Donations"],
    }),
    recordDonation: builder.mutation<DonationRecord, CreateDonationRecordInput>(
      {
        queryFn: (input) =>
          runRepositoryQuery(() =>
            donationRecordRepository.createDonation(input),
          ),
        invalidatesTags: ["Donations", "Donors", "Dashboard"],
      },
    ),
  }),
});

export const {
  useListDonorsQuery,
  useCreateDonorMutation,
  useUpdateDonorAvailabilityMutation,
  useListDonationsQuery,
  useRecordDonationMutation,
} = donorsApi;

export default donorsSlice.reducer;
