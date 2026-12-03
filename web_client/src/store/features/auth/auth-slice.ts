import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  AuthSession,
  AuthUser,
  OrganizationProfile,
  OrganizationRegistrationInput,
} from "@/domain/types";
import { redhopeApi } from "@/store/api/redhope-api";

export type AuthenticatedProfile = AuthUser & {
  organization: Pick<
    OrganizationProfile,
    "id" | "name" | "type" | "verificationStatus" | "city" | "state"
  > | null;
};

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export interface AuthState {
  status: AuthStatus;
  user: AuthenticatedProfile | null;
}

const initialState: AuthState = {
  status: "loading",
  user: null,
};

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuthLoading(state) {
      state.status = "loading";
    },
    setAuthenticatedUser(state, action: PayloadAction<AuthenticatedProfile>) {
      state.status = "authenticated";
      state.user = action.payload;
    },
    clearAuthSession(state) {
      state.status = "unauthenticated";
      state.user = null;
    },
  },
});

export const { setAuthLoading, setAuthenticatedUser, clearAuthSession } =
  authSlice.actions;

export const authApi = redhopeApi.injectEndpoints({
  endpoints: (builder) => ({
    getMe: builder.query<AuthenticatedProfile, void>({
      query: () => ({ url: "/api/v1/auth/me" }),
      providesTags: ["Auth"],
    }),
    login: builder.mutation<AuthSession, { email: string; password: string }>({
      query: (credentials) => ({
        url: "/api/v1/auth/login",
        method: "POST",
        body: credentials,
      }),
      invalidatesTags: ["Auth", "Dashboard", "Organization"],
    }),
    registerOrganization: builder.mutation<
      AuthSession & { organization: OrganizationProfile },
      OrganizationRegistrationInput
    >({
      query: (input) => ({
        url: "/api/v1/auth/register-organization",
        method: "POST",
        body: input,
      }),
      invalidatesTags: ["Auth", "Dashboard", "Organization"],
    }),
  }),
});

export const {
  useGetMeQuery,
  useLazyGetMeQuery,
  useLoginMutation,
  useRegisterOrganizationMutation,
} = authApi;

export default authSlice.reducer;
