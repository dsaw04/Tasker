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
import { moveToDay } from "@/lib/dates";
import { sendInTurn } from "@/lib/in-turn";
import { countTasks } from "./task-view";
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

const removeTasks = (queryClient: QueryClient, taskIds: string[]) =>
  queryClient.setQueryData(tasksQuery.queryKey, (tasks) =>
    tasks?.filter(({ _id }) => !taskIds.includes(_id))
  );

/** Mutations stay pending until the refreshed list is in the cache. */
const useTaskMutation = <TVariables, TData>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  onSuccess: (data: TData, queryClient: QueryClient) => void
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (data) => onSuccess(data, queryClient),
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
    () => toast.success("Task added successfully!")
  );

export const useUpdateTask = (taskId: string) =>
  useTaskMutation(
    (input: TaskInput) => apiClient.put(`/task/${taskId}`, input),
    () => toast.success("Task updated successfully!")
  );

export const useDeleteTask = (taskId: string) =>
  useTaskMutation<void, unknown>(
    () => apiClient.delete(`/task/${taskId}`),
    (_data, queryClient) => {
      removeTasks(queryClient, [taskId]);
      toast.success("Task deleted successfully!");
    }
  );

/** How many tasks the server changes in one request. */
const MAX_BULK_TASKS = 100;

interface BulkItem {
  id: string;
  /** Where to move the task to, as an ISO 8601 timestamp. */
  date?: string;
}

/** Returns the tasks that were changed, as it can fail for some of them. */
const changeTasks = async (
  action: "complete" | "delete" | "move",
  items: BulkItem[]
) => {
  const batches = Array.from(
    { length: Math.ceil(items.length / MAX_BULK_TASKS) },
    (_, index) =>
      items.slice(index * MAX_BULK_TASKS, (index + 1) * MAX_BULK_TASKS)
  );
  const results = await Promise.allSettled(
    batches.map((tasks) =>
      sendInTurn(() =>
        apiClient.post<{ data: { changedIds: string[] } }>(
          "/tasks/bulk",
          { action, tasks },
          { fetchOptions: { keepalive: true } }
        )
      )
    )
  );

  const changedIds = results.flatMap((result) =>
    result.status === "fulfilled" ? result.value.data.data.changedIds : []
  );
  const failure = results.find((result) => result.status === "rejected");
  if (failure && changedIds.length === 0) throw failure.reason;
  return changedIds;
};

/** @param change What happened to the tasks, e.g. "deleted". */
const showBulkResult = (
  changedCount: number,
  totalCount: number,
  change: string
) => {
  if (changedCount > 0) {
    toast.success(`${countTasks(changedCount)} ${change}`);
  }
  if (changedCount < totalCount) {
    toast.error(
      `${countTasks(totalCount - changedCount)} couldn't be ${change}`
    );
  }
};

export const useDeleteTasks = (tasks: Task[], onDeleted: () => void) =>
  useTaskMutation<void, string[]>(
    () => changeTasks("delete", tasks.map(({ _id }) => ({ id: _id }))),
    (changedIds, queryClient) => {
      showBulkResult(changedIds.length, tasks.length, "deleted");
      onDeleted();
      removeTasks(queryClient, changedIds);
    }
  );

/** Moves tasks to another day, each at the time it already has. */
export const useMoveTasks = (tasks: Task[], onMoved: () => void) =>
  useTaskMutation(
    (day: Date) =>
      changeTasks(
        "move",
        tasks.map(({ _id, date }) => ({
          id: _id,
          date: moveToDay(date, day).toISOString(),
        }))
      ),
    (changedIds) => {
      showBulkResult(changedIds.length, tasks.length, "moved");
      onMoved();
    }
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

const markTaskDone = async (taskId: string) => {
  // One at a time, or the refreshed lists would arrive in a jumble.
  await sendInTurn(() =>
    apiClient.put(`/tasks/${taskId}/mark-done`, undefined, {
      fetchOptions: { keepalive: true },
    })
  );
  return [taskId];
};

export const useMarkTasksDone = (tasks: Task[]) =>
  useTaskMutation<void, string[]>(
    () =>
      tasks.length === 1
        ? markTaskDone(tasks[0]._id)
        : changeTasks("complete", tasks.map(({ _id }) => ({ id: _id }))),
    (changedIds, queryClient) => {
      removeTasks(queryClient, changedIds);
      if (tasks.length === 1) {
        toast.success("Task marked as done successfully!");
      } else {
        showBulkResult(changedIds.length, tasks.length, "marked as done");
      }
    }
  );
