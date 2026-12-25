export const TASK_STATUSES = ["to-do", "check-in"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  "to-do": "To-Do",
  "check-in": "Check-In",
};

/** The answer to an invite. */
export type InviteReply = "needsAction" | "accepted" | "tentative" | "declined";

export interface GoogleEvent {
  link: string;
  /** ISO 8601 timestamp. Null for events that take all day. */
  startsAt?: string | null;
  /** Who the invite is from. Null for the user's own events. */
  organizer?: string | null;
  reply?: InviteReply | null;
}

export interface Task {
  _id: string;
  description: string;
  /** Plain text. For a Google event, its description. */
  notes?: string;
  /** ISO 8601 timestamp. */
  date: string;
  status: TaskStatus;
  isOverdue: boolean;
  /**
   * The Google Calendar event that the task was made from. Its description,
   * notes and date can only be changed there. Its date is when the event ends.
   */
  googleEvent?: GoogleEvent | null;
}

export type TaskInput = Required<
  Pick<Task, "description" | "notes" | "date" | "status">
>;
