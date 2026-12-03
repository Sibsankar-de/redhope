import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  BloodGroup,
  BloodInventoryItem,
  InventoryHistoryEntry,
  OrganizationProfile,
  PaginatedResponse,
} from "@/domain/types";
import { redhopeApi } from "@/store/api/redhope-api";

export interface InventoryUiState {
  selectedGroup: BloodGroup;
  adjustDialogOpen: boolean;
}

const initialState: InventoryUiState = {
  selectedGroup: "O_NEG",
  adjustDialogOpen: false,
};

export const inventorySlice = createSlice({
  name: "inventory",
  initialState,
  reducers: {
    setSelectedBloodGroup(state, action: PayloadAction<BloodGroup>) {
      state.selectedGroup = action.payload;
    },
    setAdjustDialogOpen(state, action: PayloadAction<boolean>) {
      state.adjustDialogOpen = action.payload;
    },
  },
});

export const { setSelectedBloodGroup, setAdjustDialogOpen } =
  inventorySlice.actions;

export interface MyInventoryResponse {
  organization: Pick<OrganizationProfile, "id" | "name" | "verificationStatus">;
  items: BloodInventoryItem[];
}

export const inventoryApi = redhopeApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyInventory: builder.query<MyInventoryResponse, void>({
      query: () => ({ url: "/api/v1/organizations/me/inventory" }),
      providesTags: ["Inventory"],
    }),
    listInventoryHistory: builder.query<
      PaginatedResponse<InventoryHistoryEntry>,
      BloodGroup | void
    >({
      query: (bloodGroup) => {
        const qs = new URLSearchParams({ limit: "50" });
        if (bloodGroup) qs.set("bloodGroup", bloodGroup);
        return { url: `/api/v1/organizations/me/inventory/history?${qs}` };
      },
      providesTags: ["InventoryHistory"],
    }),
    updateBloodGroup: builder.mutation<
      BloodInventoryItem,
      { bloodGroup: BloodGroup; unitsAvailable: number; reason?: string }
    >({
      query: ({ bloodGroup, unitsAvailable, reason }) => ({
        url: `/api/v1/organizations/me/inventory/${bloodGroup}`,
        method: "PUT",
        body: {
          unitsAvailable,
          ...(reason?.trim() ? { reason: reason.trim() } : {}),
        },
      }),
      invalidatesTags: ["Inventory", "InventoryHistory", "Dashboard"],
    }),
  }),
});

export const {
  useGetMyInventoryQuery,
  useListInventoryHistoryQuery,
  useUpdateBloodGroupMutation,
} = inventoryApi;

export default inventorySlice.reducer;
