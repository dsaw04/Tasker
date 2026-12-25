import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { tasksQuery } from "@/features/tasks/api";
import { apiClient } from "@/lib/api-client";
import type { CalendarConnection, GoogleCalendar } from "./types";

const FIRST_SYNC_CHECK_MS = 3000;

export const connectionQuery = queryOptions({
  queryKey: ["calendar"],
  queryFn: async ({ signal }) => {
    const response = await apiClient.get<{ calendar: CalendarConnection }>(
      "/calendar",
      { signal }
    );
    return response.data.calendar;
  },
  // The first sync goes on after connecting.
  refetchInterval: ({ state: { data } }) =>
    data?.state === "on" && data.isSyncing && !data.lastSyncedAt
      ? FIRST_SYNC_CHECK_MS
      : false,
});

/** Leaves for Google's own page, which comes back to the settings. */
export const useConnectCalendar = () =>
  useMutation({
    mutationFn: async () => {
      const response = await apiClient.post<{ url: string }>(
        "/calendar/connect"
      );
      window.location.assign(response.data.url);
    },
  });

/** Changes to the connection also change which tasks there are. */
const useRefreshCalendar = () => {
  const queryClient = useQueryClient();

  return () => {
    void queryClient.invalidateQueries({
      queryKey: tasksQuery.queryKey,
      refetchType: "none",
    });
    return queryClient.invalidateQueries({ queryKey: connectionQuery.queryKey });
  };
};

/** Shows the change right away, and takes it back if it can't be saved. */
export const useSetSyncing = () => {
  const queryClient = useQueryClient();
  const refresh = useRefreshCalendar();

  return useMutation({
    scope: { id: "calendar-syncing" },
    mutationFn: (isSyncing: boolean) =>
      apiClient.patch("/calendar", { isSyncing }),
    onMutate: async (isSyncing) => {
      await queryClient.cancelQueries({ queryKey: connectionQuery.queryKey });
      queryClient.setQueryData(connectionQuery.queryKey, (connection) =>
        connection && connection.state !== "off"
          ? { ...connection, isSyncing }
          : connection
      );
    },
    onSettled: refresh,
  });
};

/** Shows the change right away, and takes it back if it can't be saved. */
export const useShowCalendar = () => {
  const queryClient = useQueryClient();
  const refresh = useRefreshCalendar();

  return useMutation({
    scope: { id: "calendar-choices" },
    mutationFn: (choice: Pick<GoogleCalendar, "id" | "isShown">) =>
      apiClient.patch("/calendar/calendars", choice),
    onMutate: async ({ id, isShown }) => {
      await queryClient.cancelQueries({ queryKey: connectionQuery.queryKey });
      queryClient.setQueryData(connectionQuery.queryKey, (connection) =>
        connection && connection.state !== "off"
          ? {
              ...connection,
              calendars: connection.calendars.map((calendar) =>
                calendar.id === id ? { ...calendar, isShown } : calendar
              ),
            }
          : connection
      );
    },
    onSettled: () => {
      // A refresh would show the old choice of those still to be saved.
      const isLast =
        queryClient.isMutating({ mutationKey: ["calendar-choices"] }) === 1;
      return isLast ? refresh() : undefined;
    },
    mutationKey: ["calendar-choices"],
  });
};

export const useDisconnectCalendar = () => {
  const refresh = useRefreshCalendar();

  return useMutation({
    mutationFn: () => apiClient.delete("/calendar"),
    onSuccess: () => toast.success("Google Calendar disconnected"),
    onSettled: refresh,
  });
};
