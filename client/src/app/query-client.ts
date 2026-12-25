import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { SessionExpiredError } from "@/lib/api-client";
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: {
      /** The caller reports this mutation's errors itself. */
      suppressErrorToast?: boolean;
    };
  }
}

const MAX_RETRIES = 2;

const shouldRetry = (failureCount: number, error: Error) => {
  if (error instanceof SessionExpiredError) return false;
  const status = getErrorStatus(error);
  if (status !== undefined && status < 500) return false;
  return failureCount < MAX_RETRIES;
};

export const createQueryClient = (onSessionExpired: () => void) =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
      },
      // Try even when offline: an error is better than waiting without a word.
      mutations: { networkMode: "always" },
    },
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (error instanceof SessionExpiredError) {
          // Without observers the query belongs to a route loader, which redirects.
          if (query.getObserversCount() > 0) onSessionExpired();
          return;
        }
        // The first load renders its own error; a failed refresh needs a toast.
        if (query.state.data !== undefined) {
          toast.error(getErrorMessage(error), { id: "refresh-failed" });
        }
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _onMutateResult, mutation) => {
        if (error instanceof SessionExpiredError) {
          onSessionExpired();
        } else if (!mutation.meta?.suppressErrorToast) {
          toast.error(getErrorMessage(error));
        }
      },
    }),
  });
