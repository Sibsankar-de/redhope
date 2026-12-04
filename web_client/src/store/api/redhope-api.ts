import { createApi } from "@reduxjs/toolkit/query/react";
import { redhopeBaseQuery } from "./base-query";

export const redhopeApi = createApi({
  reducerPath: "redhopeApi",
  baseQuery: redhopeBaseQuery,
  tagTypes: [
    "Auth",
    "Organization",
    "Dashboard",
    "Inventory",
    "InventoryHistory",
    "Donors",
    "Donations",
    "Requests",
    "DonorResponses",
    "Camps",
    "Campaigns",
    "Staff",
    "Admin",
    "Analytics",
    "Ecosystem",
    "Trust",
    "Ai",
  ],
  endpoints: () => ({}),
});
