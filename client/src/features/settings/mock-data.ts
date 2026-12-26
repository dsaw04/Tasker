/*
 * The settings pages are a mockup: nothing here comes from the server or is
 * sent to it. Replace this file with an `api.ts` to make them work.
 */
import { subDays } from "date-fns";
import { toast } from "sonner";
import type { PastTask } from "./past-tasks";

export const MOCK_USER = {
  name: "Alex",
  email: "alex@example.com",
  memberSince: new Date(2026, 11, 21),
};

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

/** `/settings?login=google` shows someone who has no password yet. */
export const getMockHasPassword = (params: URLSearchParams) =>
  params.get("login") !== "google";

/** Says what would have happened, and that it didn't. */
export const showMockToast = (message: string) =>
  toast(message, { description: "Preview only. Nothing was saved." });

const SAMPLES = [
  ["Submit expense report", "to-do", "completed", 0],
  ["Water the plants", "to-do", "completed", 1],
  ["Old gym class booking", "to-do", "deleted", 2],
  ["Weekly check-in with the design team", "check-in", "completed", 3],
  ["Call the landlord about the heating", "to-do", "deleted", 4],
  ["Order birthday cake", "to-do", "completed", 5],
  ["Pay the electricity bill", "to-do", "completed", 9],
  ["Compare phone plans", "to-do", "deleted", 11],
  ["Check in with Sam about the trip", "check-in", "completed", 13],
  ["Return the parcel", "to-do", "deleted", 16],
  ["Renew passport", "to-do", "completed", 20],
  ["Mentoring catch-up", "check-in", "deleted", 24],
  ["Book flights home", "to-do", "completed", 27],
] as const;

export const getMockPastTasks = (): PastTask[] =>
  SAMPLES.map(([description, status, outcome, daysAgo], index) => ({
    id: String(index),
    description,
    status,
    outcome,
    closedAt: subDays(new Date(), daysAgo),
  }));
