import { clearAccessToken, getAccessToken } from "@/lib/auth/token";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function getApiBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL?.trim();
  return (url || "http://localhost:3000").replace(/\/$/, "");
}

function isHtmlPayload(body: string, contentType: string | null): boolean {
  if (contentType?.toLowerCase().includes("text/html")) {
    return true;
  }
  const trimmed = body.trimStart().toLowerCase();
  return trimmed.startsWith("<!doctype") || trimmed.startsWith("<html");
}

function extractErrorMessage(
  body: string,
  status: number,
  contentType: string | null,
  fallback: string,
): string {
  if (!body) return fallback;

  if (isHtmlPayload(body, contentType)) {
    if (status === 404) {
      return "API endpoint not found (404). Verify the RedHope API server is running and NEXT_PUBLIC_API_URL is set.";
    }
    return `Unexpected server response (${status}). Please try again or check API configuration.`;
  }

  try {
    const parsed = JSON.parse(body) as { message?: string | string[] };
    if (Array.isArray(parsed.message)) {
      return parsed.message.join(", ");
    }
    if (typeof parsed.message === "string" && parsed.message.trim()) {
      return parsed.message;
    }
  } catch {
    // Plain text error body
  }

  const normalized = body.replace(/\s+/g, " ").trim();
  return normalized.length > 240
    ? `${normalized.slice(0, 240)}...`
    : normalized;
}

export async function fetchJson<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    if (response.status === 401 && token && !path.startsWith("/api/v1/auth/")) {
      clearAccessToken();
    }
    const text = await response.text().catch(() => "");
    throw new ApiError(
      response.status,
      extractErrorMessage(
        text,
        response.status,
        response.headers.get("content-type"),
        response.statusText || "Request failed",
      ),
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export interface SseEventHandlers {
  onEvent: (event: string, data: unknown) => void;
}

export async function streamPostSse(
  path: string,
  body: unknown,
  handlers: SseEventHandlers,
  signal?: AbortSignal,
): Promise<void> {
  const token = getAccessToken();
  const headers = new Headers({
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  });
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    if (response.status === 401 && token && !path.startsWith("/api/v1/auth/")) {
      clearAccessToken();
    }
    const text = await response.text().catch(() => "");
    throw new ApiError(
      response.status,
      extractErrorMessage(
        text,
        response.status,
        response.headers.get("content-type"),
        response.statusText || "Request failed",
      ),
    );
  }

  if (!response.body) {
    throw new ApiError(500, "Streaming response body is unavailable.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split(/\r?\n\r?\n/);
    buffer = frames.pop() ?? "";

    for (const frame of frames) {
      if (!frame.trim()) continue;
      let eventName = "message";
      const dataLines: string[] = [];

      for (const line of frame.split(/\r?\n/)) {
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      }

      if (dataLines.length === 0) continue;
      const rawData = dataLines.join("\n");
      try {
        handlers.onEvent(eventName, JSON.parse(rawData) as unknown);
      } catch {
        handlers.onEvent(eventName, rawData);
      }
    }
  }
}
