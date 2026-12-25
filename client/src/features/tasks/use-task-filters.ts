import { useSearchParams } from "react-router";
import {
  DEFAULT_SORT,
  SORT_OPTIONS,
  type SortOption,
  type TaskFilters,
} from "./task-view";
import { useDefaultSort } from "./use-preferences";

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** The URL is user input, so anything unrecognised falls back to its default. */
export const parseTaskFilters = (
  params: URLSearchParams,
  defaultSort = DEFAULT_SORT
): TaskFilters => {
  const date = params.get("date");
  const sort = params.get("sort") as SortOption;
  const page = Number(params.get("page"));

  return {
    search: params.get("q") ?? "",
    date: date && DAY_PATTERN.test(date) ? date : null,
    sort: SORT_OPTIONS.includes(sort) ? sort : defaultSort,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
};

const toSearchParams = (
  { search, date, sort, page }: TaskFilters,
  defaultSort: SortOption
) => {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (date) params.set("date", date);
  if (sort !== defaultSort) params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  return params;
};

/** Keeps the task filters in the URL, so they survive reloads and can be shared. */
export const useTaskFilters = () => {
  const [params, setParams] = useSearchParams();
  const [defaultSort] = useDefaultSort();
  const filters = parseTaskFilters(params, defaultSort);

  /** Changing any filter returns to the first page unless a page is given. */
  const setFilters = (
    changes: Partial<TaskFilters>,
    options?: { replace?: boolean; flushSync?: boolean }
  ) => {
    setParams(
      toSearchParams({ ...filters, page: 1, ...changes }, defaultSort),
      { preventScrollReset: true, ...options }
    );
  };

  /** Link target for another page of the current results. */
  const getPageLink = (page: number) => ({
    search: toSearchParams({ ...filters, page }, defaultSort).toString(),
  });

  return { filters, setFilters, getPageLink };
};
