import { isWithinInterval, type Interval } from "date-fns";
import { toDayKey } from "@/lib/dates";
import { TASK_STATUS_LABELS, TASK_STATUSES, type Task } from "./types";

export const SORT_OPTIONS = [
  "chronological",
  "priority",
  "alphabetical",
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number];

export const DEFAULT_SORT: SortOption = "chronological";

/** What the list can be narrowed down to. */
export const TASK_KINDS = [...TASK_STATUSES, "overdue", "google"] as const;

export type TaskKind = (typeof TASK_KINDS)[number];

export const TASK_KIND_LABELS: Record<TaskKind, string> = {
  ...TASK_STATUS_LABELS,
  overdue: "Overdue",
  google: "Google events",
};

/** What the sidebar calendar, and with it the list, shows at once. */
export const CALENDAR_VIEWS = ["month", "week"] as const;

export type CalendarView = (typeof CALENDAR_VIEWS)[number];

export const PAGE_SIZES = [10, 15, 20] as const;

export type PageSize = (typeof PAGE_SIZES)[number];

export const DEFAULT_PAGE_SIZE: PageSize = 15;

export interface TaskFilters {
  search: string;
  /** Shows tasks of any of these kinds, or all tasks if there are none. */
  kinds: TaskKind[];
  /** Calendar day as `yyyy-MM-dd`. */
  date: string | null;
  view: CalendarView;
  /**
   * A day of the month or week to show, as `yyyy-MM-dd`. Null for the one that
   * has the selected day or, without one, today.
   */
  shownDay: string | null;
  sort: SortOption;
  page: number;
}

const byDate = (a: Task, b: Task) =>
  new Date(a.date).getTime() - new Date(b.date).getTime();

const comparators: Record<SortOption, (a: Task, b: Task) => number> = {
  chronological: byDate,
  priority: (a, b) =>
    Number(b.isOverdue) - Number(a.isOverdue) ||
    Number(a.status === "check-in") - Number(b.status === "check-in") ||
    byDate(a, b),
  alphabetical: (a, b) => a.description.localeCompare(b.description),
};

/** Invites that weren't accepted are no tasks that could have been missed. */
const isMissedInvite = ({ date, googleEvent }: Task, now: number) =>
  (googleEvent?.reply === "needsAction" || googleEvent?.reply === "declined") &&
  new Date(date).getTime() < now;

/** E.g. `1 task` or `3 tasks`. */
export const countTasks = (count: number) =>
  `${count} ${count === 1 ? "task" : "tasks"}`;

/** Everything but invites that are still open or were declined. */
export const isSelectable = ({ isOverdue, googleEvent }: Task) =>
  isOverdue ||
  (googleEvent?.reply !== "needsAction" && googleEvent?.reply !== "declined");

/** A task can be of several kinds, e.g. an overdue check-in. */
const isOfKind = (task: Task, kind: TaskKind) => {
  if (kind === "overdue") return task.isOverdue;
  if (kind === "google") return Boolean(task.googleEvent);
  // Google events have a status too, but nobody chose it.
  return !task.googleEvent && task.status === kind;
};

/** Applies the filters within a month or week, and re-evaluates which tasks are overdue at `now`. */
export const getTaskView = (
  tasks: Task[],
  filters: Pick<TaskFilters, "search" | "kinds" | "date" | "sort" | "page">,
  period: Interval,
  now: number,
  pageSize: PageSize = DEFAULT_PAGE_SIZE
) => {
  const search = filters.search.trim().toLowerCase();

  const matches = tasks
    .filter(
      (task) =>
        isWithinInterval(task.date, period) &&
        !isMissedInvite(task, now) &&
        [task.description, task.notes].some((text) =>
          text?.toLowerCase().includes(search)
        ) &&
        (!filters.date || toDayKey(task.date) === filters.date)
    )
    .map((task) => ({
      ...task,
      isOverdue: new Date(task.date).getTime() < now,
    }))
    .filter(
      (task) =>
        filters.kinds.length === 0 ||
        filters.kinds.some((kind) => isOfKind(task, kind))
    )
    .sort(comparators[filters.sort]);

  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  // The list can shrink underneath the page the user is on.
  const page = Math.min(filters.page, pageCount);

  return {
    /** Those on every page. */
    allTasks: matches,
    tasks: matches.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageCount,
  };
};
