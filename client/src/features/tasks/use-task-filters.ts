import { useSearchParams } from "react-router";
import {
  CALENDAR_VIEWS,
  DEFAULT_SORT,
  SORT_OPTIONS,
  TASK_KINDS,
  type CalendarView,
  type SortOption,
  type TaskFilters,
} from "./task-view";
import { useCalendarView, useDefaultSort } from "./use-preferences";

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const parseDay = (day: string | null) =>
  day && DAY_PATTERN.test(day) ? day : null;

/** What is left out of the URL. */
const DEFAULTS = { sort: DEFAULT_SORT, view: "month" as CalendarView };

/** The URL is user input, so anything unrecognised falls back to its default. */
export const parseTaskFilters = (
  params: URLSearchParams,
  defaults = DEFAULTS
): TaskFilters => {
  const date = parseDay(params.get("date"));
  const view = params.get("view") as CalendarView;
  const sort = params.get("sort") as SortOption;
  const page = Number(params.get("page"));
  const kinds = params.get("only")?.split(",") ?? [];

  return {
    search: params.get("q") ?? "",
    kinds: TASK_KINDS.filter((kind) => kinds.includes(kind)),
    date,
    view: CALENDAR_VIEWS.includes(view) ? view : defaults.view,
    // The selected day is always in view.
    shownDay: date ? null : parseDay(params.get("shown")),
    sort: SORT_OPTIONS.includes(sort) ? sort : defaults.sort,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
};

const toSearchParams = (
  { search, kinds, date, view, shownDay, sort, page }: TaskFilters,
  defaults: typeof DEFAULTS
) => {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (kinds.length > 0) params.set("only", kinds.join(","));
  if (date) params.set("date", date);
  if (view !== defaults.view) params.set("view", view);
  if (shownDay) params.set("shown", shownDay);
  if (sort !== defaults.sort) params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  return params;
};

/** Keeps the task filters in the URL, so they survive reloads and can be shared. */
export const useTaskFilters = () => {
  const [params, setParams] = useSearchParams();
  const [sort] = useDefaultSort();
  const [view] = useCalendarView();
  const defaults = { sort, view };
  const filters = parseTaskFilters(params, defaults);

  /** Changing any filter returns to the first page unless a page is given. */
  const setFilters = (
    changes: Partial<TaskFilters>,
    options?: { replace?: boolean; flushSync?: boolean }
  ) => {
    setParams(
      toSearchParams({ ...filters, page: 1, ...changes }, defaults),
      { preventScrollReset: true, ...options }
    );
  };

  /** Link target for another page of the current results. */
  const getPageLink = (page: number) => ({
    search: toSearchParams({ ...filters, page }, defaults).toString(),
  });

  return { filters, setFilters, getPageLink };
};
