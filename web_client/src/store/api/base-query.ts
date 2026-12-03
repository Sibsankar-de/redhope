import type { BaseQueryFn } from "@reduxjs/toolkit/query";
import { ApiError, fetchJson } from "@/lib/api/client";

export interface ApiQueryArgs {
  url: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
}

export interface ApiQueryError {
  status: number;
  message: string;
}

export function serializeApiError(
  err: unknown,
  fallback = "Request failed.",
): ApiQueryError {
  if (err instanceof ApiError) {
    return { status: err.status, message: err.message };
  }
  if (err instanceof Error) {
    return { status: 500, message: err.message };
  }
  return { status: 500, message: fallback };
}

export function isUnauthorizedError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const status = (error as { status?: unknown }).status;
  return status === 401 || status === 403;
}

export function getQueryErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (!error) return fallback;
  if (typeof error === "object" && "message" in error) {
    const msg = (error as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim()) {
      return msg;
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

export const redhopeBaseQuery: BaseQueryFn<
  ApiQueryArgs,
  unknown,
  ApiQueryError
> = async ({ url, method = "GET", body }) => {
  try {
    const data = await fetchJson<unknown>(url, {
      method,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    return { data };
  } catch (err) {
    return { error: serializeApiError(err) };
  }
};

export async function runRepositoryQuery<T>(
  fn: () => Promise<T>,
  fallback?: string,
): Promise<{ data: T } | { error: ApiQueryError }> {
  try {
    const data = await fn();
    return { data };
  } catch (err) {
    return { error: serializeApiError(err, fallback) };
  }
}
