import {
  queryOptions,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { pastTasksQuery } from "@/features/settings/past-tasks";
import { streakQuery } from "@/features/streak/api";
import { apiClient } from "@/lib/api-client";
import { getErrorStatus } from "@/lib/api-error";
import { sendInTurn } from "@/lib/in-turn";
import type { InviteReply, Task, TaskInput } from "./types";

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

const setReply = (
  queryClient: QueryClient,
  taskId: string,
  reply: InviteReply
) =>
  queryClient.setQueryData(tasksQuery.queryKey, (tasks) =>
    tasks?.map((task) =>
      task._id === taskId && task.googleEvent
        ? { ...task, googleEvent: { ...task.googleEvent, reply } }
        : task
    )
  );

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

/** Shows the answer right away, and takes it back if it can't be sent. */
export const useReplyToInvite = (taskId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    scope: { id: `reply-${taskId}` },
    mutationFn: (reply: InviteReply) =>
      apiClient.put(`/calendar/replies/${taskId}`, { reply }),
    onMutate: async (reply) => {
      await queryClient.cancelQueries({ queryKey: tasksQuery.queryKey });
      const previous = queryClient
        .getQueryData(tasksQuery.queryKey)
        ?.find(({ _id }) => _id === taskId)?.googleEvent?.reply;
      setReply(queryClient, taskId, reply);
      return previous;
    },
    onError: (_error, _reply, previous) => {
      if (previous) setReply(queryClient, taskId, previous);
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: tasksQuery.queryKey }),
  });
};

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
