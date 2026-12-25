import axios, { isAxiosError } from "axios";

declare module "axios" {
  export interface AxiosRequestConfig {
    /** Set on requests that must not trigger a session refresh on a 401. */
    skipSessionRefresh?: boolean;
  }
}

/** The session is gone and can't be refreshed: the user has to sign in again. */
export class SessionExpiredError extends Error {
  constructor() {
    super("Your session has expired. Please log in again.");
    this.name = "SessionExpiredError";
  }
}

/**
 * Authentication is entirely cookie based: the server sets httpOnly access and
 * refresh cookies, so there is no token for this code to read or attach.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
});

let pendingRefresh: Promise<void> | null = null;

/**
 * The server rotates the refresh token on every call, so two refreshes at once
 * would invalidate each other. Concurrent callers share a single request.
 */
const refreshSession = () => {
  pendingRefresh ??= apiClient
    .post("/users/refresh", {}, { skipSessionRefresh: true })
    .then(() => undefined)
    .finally(() => {
      pendingRefresh = null;
    });
  return pendingRefresh;
};

apiClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (
    !isAxiosError(error) ||
    error.response?.status !== 401 ||
    !error.config ||
    error.config.skipSessionRefresh
  ) {
    throw error;
  }

  try {
    await refreshSession();
  } catch (refreshError) {
    const status = isAxiosError(refreshError)
      ? refreshError.response?.status
      : undefined;
    // Only a rejected refresh token means "signed out". An outage does not.
    throw status === 401 || status === 403
      ? new SessionExpiredError()
      : refreshError;
  }

  return apiClient.request({ ...error.config, skipSessionRefresh: true });
});
