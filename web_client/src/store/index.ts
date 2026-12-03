import { configureStore } from "@reduxjs/toolkit";
import { redhopeApi } from "./api/redhope-api";
import authReducer from "./features/auth/auth-slice";
import donorsReducer from "./features/donors/donors-slice";
import inventoryReducer from "./features/inventory/inventory-slice";
import requestsReducer from "./features/requests/requests-slice";

export function makeStore() {
  return configureStore({
    reducer: {
      [redhopeApi.reducerPath]: redhopeApi.reducer,
      auth: authReducer,
      inventory: inventoryReducer,
      requests: requestsReducer,
      donors: donorsReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(redhopeApi.middleware),
  });
}

export const store = makeStore();

export type AppStore = typeof store;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
