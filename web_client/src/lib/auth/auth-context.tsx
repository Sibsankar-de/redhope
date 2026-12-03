"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import type { OrganizationRegistrationInput } from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
  subscribeAuthChange,
} from "@/lib/auth/token";
import { redhopeApi } from "@/store/api/redhope-api";
import {
  clearAuthSession,
  setAuthenticatedUser,
  setAuthLoading,
  useLazyGetMeQuery,
  useLoginMutation,
  useRegisterOrganizationMutation,
  type AuthenticatedProfile,
  type AuthStatus,
} from "@/store/features/auth/auth-slice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export type { AuthenticatedProfile, AuthStatus };

export interface AuthContextValue {
  status: AuthStatus;
  user: AuthenticatedProfile | null;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<AuthenticatedProfile>;
  registerOrganization: (
    input: OrganizationRegistrationInput,
  ) => Promise<AuthenticatedProfile>;
  signOut: () => void;
  refreshUser: () => Promise<void>;
}

const PUBLIC_AUTH_ROUTES = new Set(["/login", "/onboarding"]);

export function isPublicAuthRoute(pathname: string): boolean {
  return PUBLIC_AUTH_ROUTES.has(pathname);
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

function toApiError(err: unknown, fallback: string): ApiError {
  if (err instanceof ApiError) return err;
  if (
    err &&
    typeof err === "object" &&
    "status" in err &&
    "message" in err &&
    typeof (err as { status: unknown }).status === "number" &&
    typeof (err as { message: unknown }).message === "string"
  ) {
    const typed = err as { status: number; message: string };
    return new ApiError(typed.status, typed.message);
  }
  return new ApiError(500, fallback);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const authState = useAppSelector((state) => state.auth);
  const [triggerGetMe] = useLazyGetMeQuery();
  const [loginMutation] = useLoginMutation();
  const [registerMutation] = useRegisterOrganizationMutation();

  const token = React.useSyncExternalStore(
    subscribeAuthChange,
    getAccessToken,
    () => null,
  );

  const fetchProfile = React.useCallback(async () => {
    dispatch(setAuthLoading());
    try {
      const profile = await triggerGetMe(undefined, false).unwrap();
      dispatch(setAuthenticatedUser(profile));
      return profile;
    } catch (err) {
      const apiErr = toApiError(err, "Session expired.");
      if (apiErr.status === 401) {
        clearAccessToken();
      }
      dispatch(clearAuthSession());
      return null;
    }
  }, [dispatch, triggerGetMe]);

  React.useEffect(() => {
    if (!token) {
      dispatch(clearAuthSession());
      return;
    }
    void fetchProfile();
  }, [token, dispatch, fetchProfile]);

  const status: AuthStatus = !token ? "unauthenticated" : authState.status;
  const user = status === "authenticated" ? authState.user : null;

  React.useEffect(() => {
    if (status === "loading") return;

    const onPublicRoute = isPublicAuthRoute(pathname);
    if (status === "unauthenticated" && !onPublicRoute) {
      router.replace("/login");
    } else if (status === "authenticated" && onPublicRoute) {
      router.replace(user?.role === "ADMIN" ? "/admin" : "/");
    }
  }, [status, pathname, router, user?.role]);

  const refreshUser = React.useCallback(async () => {
    const activeToken = getAccessToken();
    if (!activeToken) {
      dispatch(clearAuthSession());
      return;
    }
    await fetchProfile();
  }, [dispatch, fetchProfile]);

  const signIn = React.useCallback(
    async (email: string, password: string) => {
      try {
        const session = await loginMutation({ email, password }).unwrap();
        setAccessToken(session.accessToken);
        const profile = await triggerGetMe(undefined, false).unwrap();
        dispatch(setAuthenticatedUser(profile));
        return profile;
      } catch (err) {
        throw toApiError(err, "Unable to sign in right now.");
      }
    },
    [dispatch, loginMutation, triggerGetMe],
  );

  const registerOrganization = React.useCallback(
    async (input: OrganizationRegistrationInput) => {
      try {
        const result = await registerMutation(input).unwrap();
        setAccessToken(result.accessToken);
        const profile = await triggerGetMe(undefined, false).unwrap();
        dispatch(setAuthenticatedUser(profile));
        return profile;
      } catch (err) {
        throw toApiError(
          err,
          "Unable to register organization. Please try again.",
        );
      }
    },
    [dispatch, registerMutation, triggerGetMe],
  );

  const signOut = React.useCallback(() => {
    clearAccessToken();
    dispatch(clearAuthSession());
    dispatch(redhopeApi.util.resetApiState());
    router.replace("/login");
  }, [dispatch, router]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      isAuthenticated: status === "authenticated",
      signIn,
      registerOrganization,
      signOut,
      refreshUser,
    }),
    [status, user, signIn, registerOrganization, signOut, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
