import { describe, expect, it } from "vitest";
import {
  getDueDay,
  getInitialDay,
  getNewMonthLabel,
  getWeekLabel,
} from "./calendar-days";

describe("getDueDay", () => {
  const now = new Date(2026, 11, 25, 12).getTime();

  it("names the days around today", () => {
    expect(getDueDay(new Date(2026, 11, 24, 17), now)).toEqual({
      title: "Yesterday",
      detail: "Thu 24 Dec",
    });
    expect(getDueDay(new Date(2026, 11, 25, 23, 59), now).title).toBe("Today");
    expect(getDueDay(new Date(2026, 11, 26, 0, 1), now).title).toBe("Tomorrow");
  });

  it("uses the weekday otherwise, with the year only when it differs", () => {
    expect(getDueDay(new Date(2026, 11, 28), now)).toEqual({
      title: "Monday",
      detail: "28 Dec",
    });
    expect(getDueDay(new Date(2027, 0, 1), now).detail).toBe("1 Jan 2027");
  });
});

describe("getWeekLabel", () => {
  it("only repeats the month when the week spans two", () => {
    expect(getWeekLabel(new Date(2026, 11, 27))).toBe("21st to 27th Dec");
    expect(getWeekLabel(new Date(2026, 11, 28))).toBe("28th Dec to 3rd Jan");
  });
});

describe("getNewMonthLabel", () => {
  it("only includes the year when that changes too", () => {
    expect(getNewMonthLabel(new Date(2027, 0, 1))).toBe("January 2027");
    expect(getNewMonthLabel(new Date(2026, 9, 1))).toBe("October");
  });
});

describe("getInitialDay", () => {
  it("falls back to today for a day that doesn't exist", () => {
    const today = new Date().toDateString();
    expect(getInitialDay("2026-13-45").toDateString()).toBe(today);
    expect(getInitialDay(null).toDateString()).toBe(today);
  });
});
