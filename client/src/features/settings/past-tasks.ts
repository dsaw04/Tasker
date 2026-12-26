import { differenceInCalendarDays } from "date-fns";
import { useOutletContext } from "react-router";
import type { TaskStatus } from "@/features/tasks/types";

export type Outcome = "completed" | "deleted";

/** A task that has left the list, until it is permanently deleted. */
export interface PastTask {
  id: string;
  description: string;
  status: TaskStatus;
  outcome: Outcome;
  /** When it was completed or deleted. */
  closedAt: Date;
}

/** How long past tasks are kept. Shortest first. */
export const RETENTIONS = [
  { value: "week", label: "After a week", days: 7 },
  { value: "month", label: "After a month", days: 30 },
  { value: "quarter", label: "After 3 months", days: 90 },
  { value: "never", label: "Never", days: Infinity },
] as const;

export type Retention = (typeof RETENTIONS)[number]["value"];

const getDays = (retention: Retention) =>
  RETENTIONS.find(({ value }) => value === retention)!.days;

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

export interface PastTasksContext {
  pastTasks: PastTask[];
  setPastTasks: (tasks: PastTask[]) => void;
  retention: Retention;
  setRetention: (retention: Retention) => void;
}

/** Shared by the settings pages through their layout. */
export const usePastTasks = () => useOutletContext<PastTasksContext>();
