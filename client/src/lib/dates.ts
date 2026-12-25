import { format } from "date-fns";

/** Calendar day in the user's time zone, e.g. `2025-05-06`. */
export const toDayKey = (date: Date | string) =>
  format(new Date(date), "yyyy-MM-dd");

/** Value for an `<input type="datetime-local">`, in the user's time zone. */
export const toDateTimeInputValue = (date: Date | string) =>
  format(new Date(date), "yyyy-MM-dd'T'HH:mm");
