import { useStoredChoice } from "@/lib/use-stored-choice";
import {
  CALENDAR_VIEWS,
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT,
  PAGE_SIZES,
  SORT_OPTIONS,
} from "./task-view";

/*
 * Preferences rather than filters, so they're kept in the browser and not in
 * the URL. They can be changed on the settings page.
 */

export const usePageSize = () =>
  useStoredChoice("tasker:tasks-per-page", PAGE_SIZES, DEFAULT_PAGE_SIZE);

export const useDefaultSort = () =>
  useStoredChoice("tasker:default-sort", SORT_OPTIONS, DEFAULT_SORT);

/** What the sidebar calendar opens on. */
export const useCalendarView = () =>
  useStoredChoice("tasker:calendar-view", CALENDAR_VIEWS, "month");
