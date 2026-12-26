import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTaskFormSchema } from "./schemas";

const isAllowed = (time: string, unchangedDate?: string) =>
  createTaskFormSchema(unchangedDate).safeParse({
    description: "Walk the duck",
    notes: "",
    day: "2025-05-06",
    time,
    status: "to-do",
  }).success;

describe("the date of a task", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2025, 4, 6, 7, 54, 40) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("can be the current minute, or the one that just ended", () => {
    expect(["07:55", "07:54", "07:53"].map((time) => isAllowed(time))).toEqual([
      true,
      true,
      true,
    ]);
    expect(isAllowed("07:52")).toBe(false);
  });

  it("can stay in the past, but not move there", () => {
    expect(isAllowed("06:00", "2025-05-06T06:00")).toBe(true);
    expect(isAllowed("06:01", "2025-05-06T06:00")).toBe(false);
  });
});
