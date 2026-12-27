import { describe, expect, it } from "vitest";
import { LeafCalendar } from "./leaf-calendar";

const FRAME = 1 / 60;

const run = (calendar: LeafCalendar, seconds: number) => {
  for (let time = 0; time < seconds; time += FRAME) calendar.step(FRAME);
};

describe("LeafCalendar", () => {
  it("starts empty and grows into the artwork", () => {
    const calendar = new LeafCalendar(5);
    expect([...calendar.days].some((day) => calendar.poseOf(day))).toBe(false);

    run(calendar, 4);
    const poses = [...calendar.days].map((day) => calendar.poseOf(day)!);
    expect(poses).toHaveLength(26);
    expect(poses.every((pose) => Math.abs(pose.size - 1) < 0.05)).toBe(true);
    expect(poses.filter((pose) => pose.done === 0)).toHaveLength(1);
  });

  it("replaces a finished week with a new one", () => {
    const calendar = new LeafCalendar(5);
    // Friday, Saturday and Sunday get done.
    run(calendar, 3 * 4.5 + 4);

    expect(calendar.weeks).toEqual([1, 2, 3, 4, 5]);
    expect(Math.min(...calendar.days)).toBeGreaterThanOrEqual(7);
    expect(Math.max(...calendar.days)).toBe(35);
  });

  it("doesn't collect leaves or break when it runs for a long time", () => {
    const calendar = new LeafCalendar(7);
    for (let minute = 0; minute < 20; minute++) {
      calendar.brush(200, 200, 500, 500);
      run(calendar, 60);
    }
    const poses = [...calendar.days].map((day) => calendar.poseOf(day));
    expect(poses.length).toBeLessThanOrEqual(56);
    for (const pose of poses) {
      if (pose) expect(Object.values(pose).every(Number.isFinite)).toBe(true);
    }
  });

  it("puts every leaf in its place when it has to stop", () => {
    const calendar = new LeafCalendar(5);
    run(calendar, 1);
    calendar.settle();

    for (const day of calendar.days) {
      expect(calendar.poseOf(day)).toMatchObject({ size: 1, angle: 0 });
    }
  });
});
