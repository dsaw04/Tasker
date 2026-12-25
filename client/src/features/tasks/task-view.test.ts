import { describe, expect, it } from "vitest";
import { getTaskView, type TaskFilters } from "./task-view";
import type { Task } from "./types";
import { parseTaskFilters } from "./use-task-filters";

const NOW = new Date(2025, 4, 6, 12).getTime();

const task = (
  description: string,
  date: Date,
  status: Task["status"] = "to-do"
): Task => ({
  _id: description,
  description,
  date: date.toISOString(),
  status,
  isOverdue: false,
});

const tasks = [
  task("Pay rent", new Date(2025, 4, 8, 9)),
  task("call the bank", new Date(2025, 4, 7, 9), "check-in"),
  task("Buy milk", new Date(2025, 4, 5, 9)),
  task("Ask about rent", new Date(2025, 4, 8, 0, 5)),
  task("Zip files", new Date(2025, 4, 9, 9)),
];

const view = (changes: Partial<TaskFilters> = {}) =>
  getTaskView(
    tasks,
    { search: "", date: null, sort: "chronological", page: 1, ...changes },
    NOW
  );

const names = (changes?: Partial<TaskFilters>) =>
  view(changes).tasks.map(({ description }) => description);

describe("getTaskView", () => {
  it("searches anywhere in the description, ignoring case", () => {
    expect(names({ search: "RENT" })).toEqual(["Ask about rent", "Pay rent"]);
  });

  it("returns nothing when nothing matches", () => {
    expect(names({ search: "nope" })).toEqual([]);
  });

  it("filters by the local calendar day", () => {
    expect(names({ date: "2025-05-08" })).toEqual([
      "Ask about rent",
      "Pay rent",
    ]);
  });

  it("puts overdue tasks, then to-dos, first when sorting by priority", () => {
    expect(names({ sort: "priority" })).toEqual([
      "Buy milk",
      "Ask about rent",
      "Pay rent",
      "Zip files",
    ]);
  });

  it("works out which tasks are overdue at the given time", () => {
    const overdue = view().tasks.filter(({ isOverdue }) => isOverdue);
    expect(overdue.map(({ description }) => description)).toEqual(["Buy milk"]);
  });

  it("falls back to the last page when the list has shrunk", () => {
    expect(view({ page: 2 }).tasks).toHaveLength(1);
    expect(view({ page: 2, search: "rent" })).toMatchObject({
      page: 1,
      pageCount: 1,
      tasks: [{}, {}],
    });
  });
});

describe("parseTaskFilters", () => {
  it("ignores values it doesn't recognise", () => {
    const params = new URLSearchParams("date=tomorrow&sort=random&page=-2");
    expect(parseTaskFilters(params)).toEqual({
      search: "",
      date: null,
      sort: "chronological",
      page: 1,
    });
  });
});
