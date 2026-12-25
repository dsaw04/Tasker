/*
 * The Google Calendar settings are a mockup: nothing here comes from the server
 * or is sent to it.
 */
import { toast } from "sonner";

export const MOCK_EMAIL = "alex@example.com";

export const CALENDAR_STATES = [
  "off",
  "busy",
  "on",
  "denied",
  "expired",
] as const;
export type CalendarState = (typeof CALENDAR_STATES)[number];

/** `/settings?calendar=expired` opens the page in that state. */
export const getMockCalendarState = (params: URLSearchParams): CalendarState =>
  CALENDAR_STATES.find((state) => state === params.get("calendar")) ?? "on";

/** Says what would have happened, and that it didn't. */
export const showMockToast = (message: string) =>
  toast(message, { description: "Preview only. Nothing was saved." });
