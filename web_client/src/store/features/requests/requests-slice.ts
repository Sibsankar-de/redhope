import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  BloodRequest,
  BloodRequestResponse,
  DonorResponse,
  PaginatedResponse,
  ResponseStatus,
  RoutedRequest,
} from "@/domain/types";
import { redhopeApi } from "@/store/api/redhope-api";

export type RequestSortMode = "priority" | "units_remaining" | "newest";

/** `routed`: requests the platform sent to this organization; `all`: every request. */
export type RequestScope = "routed" | "all";

export interface RequestsUiState {
  scope: RequestScope;
  statusFilter: string;
  urgencyFilter: string;
  groupFilter: string;
  sortMode: RequestSortMode;
  searchQuery: string;
  activeRequestId: string | null;
}

const initialState: RequestsUiState = {
  scope: "routed",
  statusFilter: "OPEN",
  urgencyFilter: "ALL",
  groupFilter: "ALL",
  sortMode: "priority",
  searchQuery: "",
  activeRequestId: null,
};

export const requestsSlice = createSlice({
  name: "requests",
  initialState,
  reducers: {
    setScope(state, action: PayloadAction<RequestScope>) {
      state.scope = action.payload;
    },
    setStatusFilter(state, action: PayloadAction<string>) {
      state.statusFilter = action.payload;
    },
    setUrgencyFilter(state, action: PayloadAction<string>) {
      state.urgencyFilter = action.payload;
    },
    setGroupFilter(state, action: PayloadAction<string>) {
      state.groupFilter = action.payload;
    },
    setSortMode(state, action: PayloadAction<RequestSortMode>) {
      state.sortMode = action.payload;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setActiveRequestId(state, action: PayloadAction<string | null>) {
      state.activeRequestId = action.payload;
    },
  },
});

export const {
  setScope,
  setStatusFilter,
  setUrgencyFilter,
  setGroupFilter,
  setSortMode,
  setSearchQuery,
  setActiveRequestId,
} = requestsSlice.actions;

export const requestsApi = redhopeApi.injectEndpoints({
  endpoints: (builder) => ({
    listRequests: builder.query<
      PaginatedResponse<BloodRequest>,
      { status?: string } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams({ limit: "50" });
        if (params?.status) qs.set("status", params.status);
        return { url: `/api/v1/requests?${qs}` };
      },
      providesTags: ["Requests"],
    }),
    listRoutedRequests: builder.query<PaginatedResponse<RoutedRequest>, void>({
      query: () => ({ url: "/api/v1/requests/routed?limit=100" }),
      providesTags: ["Requests"],
    }),
    listDonorResponses: builder.query<DonorResponse[], string>({
      query: (requestId) => ({
        url: `/api/v1/requests/${requestId}/donor-responses`,
      }),
      providesTags: (_result, _error, requestId) => [
        { type: "DonorResponses", id: requestId },
      ],
    }),
    respondToRequest: builder.mutation<
      BloodRequestResponse,
      {
        requestId: string;
        status: ResponseStatus;
        unitsOffered: number;
        message?: string;
      }
    >({
      query: ({ requestId, status, unitsOffered, message }) => ({
        url: `/api/v1/requests/${requestId}/respond`,
        method: "POST",
        body: {
          status,
          unitsOffered,
          ...(message?.trim() ? { message: message.trim() } : {}),
        },
      }),
      invalidatesTags: ["Requests", "Dashboard"],
    }),
  }),
});

export const {
  useListRequestsQuery,
  useListRoutedRequestsQuery,
  useListDonorResponsesQuery,
  useRespondToRequestMutation,
} = requestsApi;

export default requestsSlice.reducer;
