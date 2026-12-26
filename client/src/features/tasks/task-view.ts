import { toDayKey } from "@/lib/dates";
import type { Task } from "./types";

export const SORT_OPTIONS = [
  "chronological",
  "priority",
  "alphabetical",
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number];

export const DEFAULT_SORT: SortOption = "chronological";

/** What the sidebar calendar shows at once. */
export const CALENDAR_VIEWS = ["month", "week"] as const;

export type CalendarView = (typeof CALENDAR_VIEWS)[number];

export const PAGE_SIZES = [10, 15, 20] as const;

export type PageSize = (typeof PAGE_SIZES)[number];

export const DEFAULT_PAGE_SIZE: PageSize = 15;

export interface TaskFilters {
  search: string;
  /** Calendar day as `yyyy-MM-dd`. */
  date: string | null;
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

/** Applies the filters, and re-evaluates which tasks are overdue at `now`. */
export const getTaskView = (
  tasks: Task[],
  filters: TaskFilters,
  now: number,
  pageSize: PageSize = DEFAULT_PAGE_SIZE
) => {
  const search = filters.search.trim().toLowerCase();

  const matches = tasks
    .filter(
      (task) =>
        task.description.toLowerCase().includes(search) &&
        (!filters.date || toDayKey(task.date) === filters.date)
    )
    .map((task) => ({
      ...task,
      isOverdue: new Date(task.date).getTime() < now,
    }))
    .sort(comparators[filters.sort]);

  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  // The list can shrink underneath the page the user is on.
  const page = Math.min(filters.page, pageCount);

  return {
    tasks: matches.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageCount,
  };
};
