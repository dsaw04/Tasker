import { format, set } from "date-fns";

/** Calendar day in the user's time zone, e.g. `2025-05-06`. */
export const toDayKey = (date: Date | string) =>
  format(new Date(date), "yyyy-MM-dd");

/** Value for an `<input type="time">`, in the user's time zone. */
export const toTimeInputValue = (date: Date | string) =>
  format(new Date(date), "HH:mm");

/** The same time on another day, both in the user's time zone. */
export const moveToDay = (date: Date | string, day: Date) =>
  set(new Date(date), {
    year: day.getFullYear(),
    month: day.getMonth(),
    date: day.getDate(),
  });

/** Local date and time from the values of a date and a time input. */
export const joinDateTime = (day: string, time: string) => `${day}T${time}`;
