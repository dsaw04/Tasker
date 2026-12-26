import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isSameYear,
  isToday,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import type { CalendarView } from "./task-view";

/** What every calendar on the page needs to filter the list. */
export interface DayFilterProps {
  /** Days that have at least one task, as `yyyy-MM-dd`. */
  taskDays: Set<string>;
  selectedDay: string | null;
  onSelect: (day: string | null) => void;
  /** Any day of the month or week to show. */
  shownDay: Date;
  onShow: (day: Date) => void;
}

/** Marks today with a soft tint, as a solid fill means the day is selected. */
export const TODAY_CLASSES =
  "bg-primary/15 font-semibold text-primary hover:bg-primary/20 hover:text-primary";

/** Weeks start on Monday. */
export const getWeekStart = (date: Date) =>
  startOfWeek(date, { weekStartsOn: 1 });

export const getWeekDays = (date: Date) => {
  const start = getWeekStart(date);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
};

/** The month or week that a day is in. */
export const getPeriod = (view: CalendarView, date: Date) =>
  view === "month"
    ? { start: startOfMonth(date), end: endOfMonth(date) }
    : { start: getWeekStart(date), end: endOfWeek(date, { weekStartsOn: 1 }) };

/** The day a calendar opens on. The selected day comes from the URL. */
export const getInitialDay = (selectedDay: string | null) => {
  const day = selectedDay ? parseISO(selectedDay) : null;
  return day && isValid(day) ? day : new Date();
};

/** Accessible name of a day button, e.g. `Friday 25 December, today`. */
export const getDayLabel = (date: Date, hasTasks: boolean) =>
  [
    format(date, "EEEE d MMMM"),
    isToday(date) && "today",
    hasTasks && "has tasks",
  ]
    .filter(Boolean)
    .join(", ");

/** E.g. `21st to 27th Dec`, or `28th Dec to 3rd Jan` across two months. */
export const getWeekLabel = (date: Date) => {
  const [start, end] = [getWeekStart(date), addDays(getWeekStart(date), 6)];
  return `${format(start, isSameMonth(start, end) ? "do" : "do MMM")} to ${format(end, "do MMM")}`;
};

/** Name of a month that has just begun. Only January needs its year. */
export const getNewMonthLabel = (date: Date) =>
  format(date, date.getMonth() === 0 ? "MMMM yyyy" : "MMMM");

const RELATIVE_DAYS = new Map([
  [-1, "Yesterday"],
  [0, "Today"],
  [1, "Tomorrow"],
]);

/** The two lines that say which day a task is due. */
export const getDueDay = (date: Date, now: number) => {
  const relativeDay = RELATIVE_DAYS.get(differenceInCalendarDays(date, now));
  if (relativeDay) {
    return { title: relativeDay, detail: format(date, "EEE d MMM") };
  }
  return {
    title: format(date, "EEEE"),
    detail: format(date, isSameYear(date, now) ? "d MMM" : "d MMM yyyy"),
  };
};
