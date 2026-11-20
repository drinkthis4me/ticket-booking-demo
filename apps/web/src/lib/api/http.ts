/**
 * Small same-origin API client for the NestJS server.
 *
 * Next.js rewrites `/api/*` to `API_URL`, so browser calls stay on the web
 * origin. That keeps the session cookie (`__Host-sid`) and the server's
 * cross-origin checks working without exposing `API_URL` to the client.
 */

type ApiSchema<T> = {
  safeParse: (data: unknown) => { success: true; data: T } | { success: false };
};

type ApiRequestOptions<T> = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  schema?: ApiSchema<T>;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function messageFromBody(body: unknown, status: number): string {
  if (body && typeof body === "object" && "message" in body) {
    const message = (body as { message: unknown }).message;

    if (typeof message === "string" && message.length > 0) {
      return message;
    }

    if (Array.isArray(message) && message.every((item) => typeof item === "string")) {
      return message.join(" ");
    }
  }

  return `The request could not be completed (${status}).`;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions<T> = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`/api/v1${path}`, {
      method: options.method ?? "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, "Unable to reach the server. Please try again.");
  }

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new ApiError(response.status, messageFromBody(body, response.status));
  }

  if (!options.schema) {
    return undefined as T;
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  const parsed = options.schema.safeParse(payload);

  if (!parsed.success) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return parsed.data;
}
