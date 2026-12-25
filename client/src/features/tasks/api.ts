import {
  queryOptions,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { streakQuery } from "@/features/streak/api";
import { apiClient, SessionExpiredError } from "@/lib/api-client";
import type { Task, TaskInput } from "./types";

export const tasksQuery = queryOptions({
  queryKey: ["tasks"],
  queryFn: async ({ signal }) => {
    const response = await apiClient.get<{ data: Task[] }>("/tasks", {
      signal,
    });
    return response.data.data;
  },
});

/**
 * Fetching tasks makes the server reset the streak when something has become
 * overdue, so the streak is only worth reading once the tasks have loaded.
 */
const refreshTasksAndStreak = async (queryClient: QueryClient) => {
  await queryClient.invalidateQueries({ queryKey: tasksQuery.queryKey });
  await queryClient.invalidateQueries({ queryKey: streakQuery.queryKey });
};

/** Mutations stay pending until the refreshed list is in the cache. */
const useTaskMutation = <TVariables>(
  mutationFn: (variables: TVariables) => Promise<unknown>,
  successMessage: string
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => {
      toast.success(successMessage);
    },
    // Also refresh after a failure: a rejected edit often means a stale list.
    onSettled: (_data, error) =>
      error instanceof SessionExpiredError
        ? undefined
        : refreshTasksAndStreak(queryClient),
  });
};

export const useCreateTask = () =>
  useTaskMutation(
    (input: TaskInput) => apiClient.post("/task", input),
    "Task added successfully!"
  );

export const useUpdateTask = (taskId: string) =>
  useTaskMutation(
    (input: TaskInput) => apiClient.put(`/task/${taskId}`, input),
    "Task updated successfully!"
  );

export const useDeleteTask = (taskId: string) =>
  useTaskMutation<void>(
    () => apiClient.delete(`/task/${taskId}`),
    "Task deleted successfully!"
  );

export const useMarkTaskDone = (taskId: string) =>
  useTaskMutation<void>(
    () => apiClient.put(`/tasks/${taskId}/mark-done`),
    "Task marked as done successfully!"
  );
