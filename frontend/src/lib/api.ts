export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

async function readError(response: Response) {
  const fallback = "Something went wrong. Please try again.";
  try {
    const body: { message?: string } = await response.json();
    return body.message ?? fallback;
  } catch {
    return fallback;
  }
}

async function request<T>(method: Method, path: string, body?: unknown) {
  const isForm = body instanceof FormData;
  const response = await fetch(`/api${path}`, {
    method,
    headers:
      body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    throw new ApiError(response.status, await readError(response));
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: <T = void>(path: string) => request<T>("DELETE", path),
};

export function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Could not reach the server. Check your connection and try again.";
}
