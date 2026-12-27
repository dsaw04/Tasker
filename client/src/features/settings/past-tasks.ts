import { queryOptions } from "@tanstack/react-query";
import { differenceInCalendarDays } from "date-fns";
import type { TaskStatus } from "@/features/tasks/types";
import { apiClient } from "@/lib/api-client";

export type Outcome = "completed" | "deleted";

/** A task that has left the list, until it is permanently deleted. */
export interface PastTask {
  id: string;
  description: string;
  status: TaskStatus;
  outcome: Outcome;
  /** When it was completed or deleted, as an ISO 8601 timestamp. */
  closedAt: string;
}

export const fetchPastTasks = async (signal?: AbortSignal) => {
  const response = await apiClient.get<{ data: PastTask[] }>("/past-tasks", {
    signal,
  });
  return response.data.data;
};

/** Most recently closed first. */
export const pastTasksQuery = queryOptions({
  queryKey: ["past-tasks"],
  queryFn: ({ signal }) => fetchPastTasks(signal),
});

/** How long past tasks are kept. Shortest first. */
export const RETENTIONS = [
  { value: "week", label: "After a week", days: 7 },
  { value: "month", label: "After a month", days: 30 },
  { value: "quarter", label: "After 3 months", days: 90 },
  { value: "never", label: "Never", days: Infinity },
] as const;

export type Retention = (typeof RETENTIONS)[number]["value"];

const DAY_MS = 24 * 60 * 60 * 1000;

const getDays = (retention: Retention) =>
  RETENTIONS.find(({ value }) => value === retention)!.days;

/** Whether the server deletes the task as soon as this retention is saved. */
export const isExpired = (
  task: PastTask,
  retention: Retention,
  now = Date.now()
) =>
  new Date(task.closedAt).getTime() + getDays(retention) * DAY_MS <= now;

/** Days until the task is permanently deleted; not positive once it's due. */
export const getDaysLeft = (
  task: PastTask,
  retention: Retention,
  now: Date = new Date()
) => getDays(retention) - differenceInCalendarDays(now, task.closedAt);

export const getDeletionLabel = (daysLeft: number) => {
  if (daysLeft === Infinity) return null;
  if (daysLeft <= 0) return "Deletes today";
  return daysLeft === 1 ? "Deletes tomorrow" : `Deletes in ${daysLeft} days`;
};
