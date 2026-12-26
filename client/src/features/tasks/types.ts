export const TASK_STATUSES = ["to-do", "check-in"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  "to-do": "To-Do",
  "check-in": "Check-In",
};

export interface Task {
  _id: string;
  description: string;
  /** ISO 8601 timestamp. */
  date: string;
  status: TaskStatus;
  isOverdue: boolean;
}

export type TaskInput = Pick<Task, "description" | "date" | "status">;
