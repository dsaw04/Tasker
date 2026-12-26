import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export const streakQuery = queryOptions({
  queryKey: ["streak"],
  queryFn: async ({ signal }) => {
    const response = await apiClient.get<{ streak: number }>(
      "/metrics/streak",
      { signal }
    );
    return response.data.streak;
  },
  // Follows the tasks instead, see `tasksQuery`.
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
});
