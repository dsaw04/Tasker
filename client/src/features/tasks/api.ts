import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { pastTasksQuery } from "@/features/settings/past-tasks";
import { streakQuery } from "@/features/streak/api";
import { apiClient } from "@/lib/api-client";
import { getErrorStatus } from "@/lib/api-error";
import { sendInTurn } from "@/lib/in-turn";
import type { Task, TaskInput } from "./types";

/**
 * Fetching tasks makes the server reset the streak when something has become
 * overdue, so the streak is only worth reading once the tasks have loaded.
 */
export const tasksQuery = queryOptions({
  queryKey: ["tasks"],
  queryFn: async ({ signal, client }) => {
    const response = await apiClient.get<{ data: Task[] }>("/tasks", {
      signal,
    });
    void client.invalidateQueries({ queryKey: streakQuery.queryKey });
    return response.data.data;
  },
});

/**
 * Mutations stay pending until the refreshed list is in the cache.
 * `removedTaskId` is the task that no longer exists after a success.
 */
const useTaskMutation = <TVariables>(
  mutationFn: (variables: TVariables) => Promise<unknown>,
  successMessage: string,
  removedTaskId?: string
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.setQueryData(tasksQuery.queryKey, (tasks) =>
        tasks?.filter(({ _id }) => _id !== removedTaskId)
      );
      toast.success(successMessage);
    },
    // Also refresh when the server rejects an edit: the list is often stale.
    // Without an answer the session or the connection is gone, so don't wait.
    onSettled: (_data, error) => {
      if (error && getErrorStatus(error) === undefined) return;
      void queryClient.invalidateQueries({ queryKey: pastTasksQuery.queryKey });
      return queryClient.invalidateQueries({
        queryKey: tasksQuery.queryKey,
        // The settings show the streak too, without the tasks.
        refetchType: "all",
      });
    },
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
    "Task deleted successfully!",
    taskId
  );

export const useMarkTaskDone = (taskId: string) =>
  useTaskMutation<void>(
    // Together, they would overwrite each other's change of the streak.
    () =>
      sendInTurn(() =>
        apiClient.put(`/tasks/${taskId}/mark-done`, undefined, {
          fetchOptions: { keepalive: true },
        })
      ),
    "Task marked as done successfully!",
    taskId
  );
