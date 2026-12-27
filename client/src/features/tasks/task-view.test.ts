import { describe, expect, it } from "vitest";
import { getPeriod } from "./calendar-days";
import {
  getTaskView,
  type PageSize,
  type TaskFilters,
  type TaskKind,
} from "./task-view";
import type { Task } from "./types";
import { parseTaskFilters } from "./use-task-filters";

const NOW = new Date(2025, 4, 6, 12).getTime();

const MAY = getPeriod("month", new Date(NOW));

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
    { search: "", kinds: [], date: null, sort: "chronological", page: 1, ...changes },
    MAY,
    NOW
  );

const names = (changes?: Partial<TaskFilters>) =>
  view(changes).tasks.map(({ description }) => description);

describe("getTaskView", () => {
  it("searches anywhere in the description, ignoring case", () => {
    expect(names({ search: "RENT" })).toEqual(["Ask about rent", "Pay rent"]);
  });

  it("searches the notes too, and leaves out invites that are over", () => {
    const past = new Date(NOW - 1000);
    const changed: Task[] = [
      { ...task("Kitchen", past), notes: "Pick tiles" },
      {
        ...task("Tiles meeting", past),
        googleEvent: { link: "", reply: "needsAction" },
      },
      {
        ...task("Tiles lunch", past),
        googleEvent: { link: "", reply: "accepted" },
      },
    ];
    const filters = {
      search: "tiles",
      kinds: [],
      date: null,
      sort: "alphabetical",
      page: 1,
    } satisfies Partial<TaskFilters>;
    expect(
      getTaskView(changed, filters, MAY, NOW).tasks.map((task) => task.description)
    ).toEqual(["Kitchen", "Tiles lunch"]);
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

  it("filters by any of the chosen kinds", () => {
    const mixed: Task[] = [
      task("Late check-in", new Date(NOW - 1000), "check-in"),
      task("Late to-do", new Date(NOW - 1000)),
      task("Check-in", new Date(NOW + 1000), "check-in"),
      // Its status means nothing, so it is no to-do.
      { ...task("Event", new Date(NOW + 1000)), googleEvent: { link: "" } },
    ];
    const getNames = (...kinds: TaskKind[]) =>
      getTaskView(
        mixed,
        { search: "", kinds, date: null, sort: "chronological", page: 1 },
        MAY,
        NOW
      ).tasks.map(({ description }) => description);

    expect(getNames()).toHaveLength(4);
    expect(getNames("to-do")).toEqual(["Late to-do"]);
    expect(getNames("check-in")).toEqual(["Late check-in", "Check-in"]);
    expect(getNames("overdue")).toEqual(["Late check-in", "Late to-do"]);
    expect(getNames("to-do", "google")).toEqual(["Late to-do", "Event"]);
  });

  it("only has the tasks of the month or week, up to its last minute", () => {
    const edges = [
      task("Sunday before", new Date(2025, 4, 4, 23, 59)),
      task("Monday", new Date(2025, 4, 5)),
      task("Sunday", new Date(2025, 4, 11, 23, 59)),
      task("Monday after", new Date(2025, 4, 12)),
      task("June", new Date(2025, 5, 1)),
    ];
    const getNames = (view: "month" | "week") =>
      getTaskView(
        edges,
        { search: "", kinds: [], date: null, sort: "chronological", page: 1 },
        getPeriod(view, new Date(NOW)),
        NOW
      ).tasks.map(({ description }) => description);

    expect(getNames("week")).toEqual(["Monday", "Sunday"]);
    expect(getNames("month")).toEqual([
      "Sunday before",
      "Monday",
      "Sunday",
      "Monday after",
    ]);
  });

  it("puts overdue tasks, then to-dos, first when sorting by priority", () => {
    expect(names({ sort: "priority" })).toEqual([
      "Buy milk",
      "Ask about rent",
      "Pay rent",
      "Zip files",
      "call the bank",
    ]);
  });

  it("works out which tasks are overdue at the given time", () => {
    const overdue = view().tasks.filter(({ isOverdue }) => isOverdue);
    expect(overdue.map(({ description }) => description)).toEqual(["Buy milk"]);
  });

  it("splits the list into pages of the chosen size, or 15", () => {
    const many = Array.from({ length: 21 }, (_, index) =>
      task(`Task ${index}`, new Date(2025, 4, 8, 9, index))
    );
    const getPage = (count: number, page: number, pageSize?: PageSize) =>
      getTaskView(
        many.slice(0, count),
        { search: "", kinds: [], date: null, sort: "chronological", page },
        MAY,
        NOW,
        pageSize
      );

    expect(getPage(15, 1)).toMatchObject({ pageCount: 1 });
    expect(getPage(16, 1).tasks).toHaveLength(15);
    expect(getPage(16, 2)).toMatchObject({
      pageCount: 2,
      tasks: [{ description: "Task 15" }],
    });
    expect(getPage(21, 3, 10)).toMatchObject({
      pageCount: 3,
      tasks: [{ description: "Task 20" }],
    });
    expect(getPage(21, 1, 20).tasks).toHaveLength(20);
  });

  it("falls back to the last page when the list has shrunk", () => {
    expect(view({ page: 2, search: "rent" })).toMatchObject({
      page: 1,
      pageCount: 1,
      tasks: [{}, {}],
    });
  });
});

describe("parseTaskFilters", () => {
  it("ignores values it doesn't recognise", () => {
    const params = new URLSearchParams("only=late,todo&date=tomorrow&view=year&shown=x&sort=random&page=-2");
    expect(parseTaskFilters(params)).toEqual({
      search: "",
      kinds: [],
      date: null,
      view: "month",
      shownDay: null,
      sort: "chronological",
      page: 1,
    });
  });
});
