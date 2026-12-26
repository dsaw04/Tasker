import assert from "node:assert/strict";
import { test } from "node:test";
import { getDailyEmailWindow } from "./dailyEmailWindow.js";

const userWith = (dailyEmail, handledAt) => ({
  settings: { dailyEmail },
  dailyEmailHandledAt: handledAt && new Date(handledAt),
});
const startOf = (user, now) =>
  getDailyEmailWindow(user, new Date(now))?.start.toISOString();

test("is due from the send time in the user's own time zone", () => {
  // 08:00 in Auckland is 19:00 UTC the day before, in summer time.
  const user = userWith(
    { time: "08:00", timeZone: "Pacific/Auckland" },
    "2026-12-24T19:00:10Z"
  );
  assert.equal(startOf(user, "2026-12-25T18:59:00Z"), undefined);
  assert.equal(
    startOf(user, "2026-12-25T19:05:00Z"),
    "2026-12-25T19:00:00.000Z"
  );
});

test("covers 24 hours", () => {
  const { start, end } = getDailyEmailWindow(
    userWith({ time: "08:00", timeZone: "UTC" }),
    new Date("2026-12-25T08:00:00Z")
  );
  assert.equal(start.toISOString(), "2026-12-25T08:00:00.000Z");
  assert.equal(end.toISOString(), "2026-12-26T08:00:00.000Z");
});

test("is not due twice for one send time", () => {
  const user = userWith(
    { time: "08:00", timeZone: "UTC" },
    "2026-12-25T08:00:10Z"
  );
  assert.equal(startOf(user, "2026-12-25T08:15:00Z"), undefined);
  assert.equal(startOf(user, "2026-12-26T07:59:00Z"), undefined);
  assert.ok(startOf(user, "2026-12-26T08:00:00Z"));
});

test("reaches every time zone when the job runs once a day", () => {
  for (const timeZone of ["America/New_York", "Asia/Singapore", "UTC"]) {
    const user = userWith({ time: "08:00", timeZone }, "2026-12-24T08:00:05Z");
    // Up to an hour back, rather than from a send time that is long gone.
    assert.ok(startOf(user, "2026-12-25T08:00:05Z") >= "2026-12-25T07:00:05");
  }
});

test("follows the clock when summer time starts and ends", () => {
  const user = userWith({ time: "08:00", timeZone: "America/New_York" });
  // The clocks change at 02:00 on 8 March and on 1 November 2026.
  assert.equal(startOf(user, "2026-03-07T13:10:00Z"), "2026-03-07T13:00:00.000Z");
  assert.equal(startOf(user, "2026-03-08T12:10:00Z"), "2026-03-08T12:00:00.000Z");
  assert.equal(startOf(user, "2026-10-31T12:10:00Z"), "2026-10-31T12:00:00.000Z");
  assert.equal(startOf(user, "2026-11-01T13:10:00Z"), "2026-11-01T13:00:00.000Z");
});

test("uses 08:00 UTC for users from before the setting", () => {
  const user = { createdAt: new Date("2025-01-01T00:00:00Z") };
  assert.equal(
    startOf(user, "2026-12-25T08:00:05Z"),
    "2026-12-25T08:00:00.000Z"
  );
});

test("doesn't email someone who registered after today's send time", () => {
  const user = { createdAt: new Date("2026-12-25T10:00:00Z") };
  assert.equal(startOf(user, "2026-12-25T10:15:00Z"), undefined);
});
