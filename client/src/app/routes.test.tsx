import {
  focusManager,
  onlineManager,
  QueryClientProvider,
} from "@tanstack/react-query";
import {
  act,
  cleanup,
  configure,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { AxiosError } from "axios";
import { format } from "date-fns";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GoogleEvent, Task } from "@/features/tasks/types";
import { ThemeProvider } from "@/features/theme/theme-provider";
import { fakeApi } from "@/test/fake-api";
import { createQueryClient } from "./query-client";
import { createRoutes } from "./routes";

// Pages are lazy, so the first test also waits for their modules to load.
configure({ asyncUtilTimeout: 4000 });

beforeAll(() => {
  // Missing from jsdom, but used by Radix, sonner and Motion.
  class FakeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", FakeObserver);
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  Element.prototype.setPointerCapture = () => {};
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return matchingQueries.has(query);
    },
    addEventListener: (_type: string, listener: QueryListener) =>
      queryListeners.set(listener, query),
    removeEventListener: (_type: string, listener: QueryListener) =>
      queryListeners.delete(listener),
    addListener() {},
    removeListener() {},
  }));
});

/** The media queries that match. None do at first, which makes it a phone. */
const matchingQueries = new Set<string>();
type QueryListener = (event: { matches: boolean }) => void;
const queryListeners = new Map<QueryListener, string>();

const startMatching = (query: string) => {
  matchingQueries.add(query);
  queryListeners.forEach((listenedQuery, listener) => {
    if (listenedQuery === query) listener({ matches: true });
  });
};

// The list starts with the current week, so that has to be the one of the tasks.
beforeEach(() => {
  vi.setSystemTime("2099-01-01T08:00:00.000Z");
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  matchingQueries.clear();
  onlineManager.setOnline(true);
  focusManager.setFocused(undefined);
  // A frame that never comes would stop all animations of the tests after it.
  if (vi.isFakeTimers()) vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

const makeTask = (description: string): Task => ({
  _id: description,
  description,
  date: "2099-01-01T09:00:30.000Z",
  status: "to-do",
  isOverdue: false,
});

const openAccountMenu = async (user: UserEvent) =>
  user.click(await screen.findByRole("button", { name: /^Account/ }));

const chooseInAccountMenu = async (user: UserEvent, name: string) => {
  await openAccountMenu(user);
  await user.click(screen.getByRole("menuitem", { name }));
};

const renderApp = (path = "/") => {
  const queryClient = createQueryClient(() => {
    void router.navigate("/login");
  });
  const router = createMemoryRouter(createRoutes(queryClient), {
    initialEntries: [path],
  });
  render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  );
  return router;
};

describe("routes", () => {
  it("sends signed-out visitors to the login page", async () => {
    fakeApi({
      "GET /tasks": () => ({ status: 401 }),
      "POST /users/refresh": () => ({ status: 401 }),
    });
    const router = renderApp();

    await screen.findByRole("heading", { name: "Welcome back" });
    expect(router.state.location.pathname).toBe("/login");
  });

  it("only opens the verification page from within the sign-up flow", async () => {
    fakeApi({});
    const router = renderApp("/verify");

    await screen.findByRole("heading", { name: "Welcome back" });
    expect(router.state.location.pathname).toBe("/login");
  });

  it("marks a ticked task as done once it can't be undone anymore", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let tasks = [makeTask("Walk the duck"), makeTask("Feed the duck")];
    let streak = 4;
    const api = fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: tasks } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak } }),
      "PUT /tasks/Walk the duck/mark-done": () => {
        tasks = tasks.slice(1);
        streak += 1;
        return { status: 200 };
      },
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderApp("/?q=walk");

    await screen.findByLabelText("Streak: 4");
    expect(screen.queryByText("Feed the duck")).toBeNull();
    await user.click(
      screen.getByRole("checkbox", { name: "Mark Walk the duck as done" })
    );

    await screen.findByText("No matching tasks");
    expect(api.count("PUT /tasks/Walk the duck/mark-done")).toBe(0);

    await act(() => vi.advanceTimersByTimeAsync(5000));
    await screen.findByLabelText("Streak: 5");
    expect(api.count("PUT /tasks/Walk the duck/mark-done")).toBe(1);
  });

  it("brings a ticked task back without telling the server", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    // Marking the task as done would be an unexpected request, and throw.
    const api = fakeApi({
      "GET /tasks": () => ({
        status: 200,
        data: { data: [makeTask("Walk the duck")] },
      }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderApp();

    const name = "Mark Walk the duck as done";
    await user.click(await screen.findByRole("checkbox", { name }));
    await screen.findByText("No pending tasks!");
    await user.click(screen.getByRole("button", { name: "Undo" }));

    expect(
      (await screen.findByRole("checkbox", { name })).ariaChecked
    ).toBe("false");
    await act(() => vi.advanceTimersByTimeAsync(6000));
    expect(api.count("PUT /tasks/Walk the duck/mark-done")).toBe(0);
  });

  it("tells the server about ticked tasks before logging out", async () => {
    let tasks = [makeTask("Walk the duck")];
    const api = fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: tasks } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
      "PUT /tasks/Walk the duck/mark-done": () => {
        tasks = [];
        return { status: 200 };
      },
      "DELETE /users/logout": () => ({ status: 200 }),
    });
    const user = userEvent.setup();
    const router = renderApp();

    await user.click(await screen.findByRole("checkbox"));
    await chooseInAccountMenu(user, "Log out");

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login")
    );
    const routes = api.calls.map(({ route }) => route);
    const markDone = routes.indexOf("PUT /tasks/Walk the duck/mark-done");
    expect(markDone).toBeGreaterThan(-1);
    expect(routes.indexOf("DELETE /users/logout")).toBeGreaterThan(markDone);
  });

  it("prefills the update form and leaves an untouched date alone", async () => {
    const updates: unknown[] = [];
    fakeApi({
      "GET /tasks": () => ({
        status: 200,
        data: { data: [makeTask("Walk the duck")] },
      }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 0 } }),
      "PUT /task/Walk the duck": ({ data }) => {
        updates.push(JSON.parse(data));
        return { status: 200 };
      },
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(
      await screen.findByRole("button", { name: "Edit Walk the duck" })
    );
    const day = screen.getByLabelText<HTMLInputElement>("Date").value;
    const time = screen.getByLabelText<HTMLInputElement>("Time").value;
    expect(new Date(`${day}T${time}`).toISOString()).toBe(
      "2099-01-01T09:00:00.000Z"
    );

    const description = screen.getByLabelText("Task description");
    await user.clear(description);
    await user.type(description, "Walk both ducks");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(updates).toEqual([
      {
        description: "Walk both ducks",
        notes: "",
        date: "2099-01-01T09:00:30.000Z",
        status: "to-do",
      },
    ]);
  });

  it.each([
    ["saves a task for now at the time of saving", 90_000, true],
    ["keeps a time that is still to come", 20_000, false],
  ])("%s", async (_name, wait, isNow) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime("2099-01-01T08:00:10.000Z");
    const added: { date: string }[] = [];
    fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: [] } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
      "POST /task": ({ data }) => {
        added.push(JSON.parse(data));
        return { status: 201 };
      },
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderApp();

    // Starts out with the next minute, 08:01.
    await user.click(await screen.findByRole("button", { name: "Add task" }));
    await user.type(screen.getByLabelText("Task description"), "Walk");
    await act(() => vi.advanceTimersByTimeAsync(wait));
    const before = Date.now();
    const dialog = within(screen.getByRole("dialog"));
    await user.click(dialog.getByRole("button", { name: "Add task" }));

    await waitFor(() => expect(added).toHaveLength(1));
    const date = Date.parse(added[0].date);
    if (isNow) {
      expect(date).toBeGreaterThanOrEqual(before);
      expect(date).toBeLessThanOrEqual(Date.now());
    } else {
      expect(added[0].date).toBe("2099-01-01T08:01:00.000Z");
    }
  });

  it("switches to the dark theme and remembers it", async () => {
    fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: [] } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
    });
    const user = userEvent.setup();
    renderApp();

    await chooseInAccountMenu(user, "Settings");
    await user.click(await screen.findByRole("radio", { name: "Dark" }));

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("tasker:theme")).toBe("dark");
  });

  it("names a day only on its first task", async () => {
    const tasks = [
      { ...makeTask("Buy milk"), date: "2099-01-02T12:00:00" },
      { ...makeTask("Pay rent"), date: "2099-01-01T12:00:00" },
      { ...makeTask("Zip files"), date: "2099-01-01T13:00:00" },
    ];
    fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: tasks } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
    });
    renderApp();

    await screen.findByRole("heading", { name: "Pay rent" });
    // Toasts are list items too, but outside of the page itself.
    const getRows = () =>
      within(screen.getByRole("main")).getAllByRole("listitem");
    expect(getRows().map((row) => row.textContent)).toEqual([
      expect.stringMatching(/^TodayThu 1 JanPay rent/),
      expect.stringMatching(/^Zip files/),
      expect.stringMatching(/^TomorrowFri 2 JanBuy milk/),
    ]);

    cleanup();
    renderApp("/?sort=alphabetical");
    await screen.findByRole("heading", { name: "Pay rent" });
    expect(getRows()[0].textContent).toMatch(/^TomorrowFri 2 JanBuy milk/);
  });

  it("lists the month or week that the calendar shows", async () => {
    startMatching("(min-width: 64rem)");
    fakeApi({
      "GET /tasks": () => ({
        status: 200,
        data: {
          data: [
            { ...makeTask("Pay rent"), date: "2099-01-01T12:00:00" },
            { ...makeTask("Buy milk"), date: "2099-01-20T12:00:00" },
            { ...makeTask("Ski trip"), date: "2099-02-20T12:00:00" },
          ],
        },
      }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
    });
    const user = userEvent.setup();
    const router = renderApp();
    const click = (name: string) =>
      user.click(screen.getByRole("button", { name }));
    // Tasks that leave the list are still there while they slide out.
    const expectTasks = (...names: string[]) =>
      waitFor(() =>
        expect(
          within(screen.getByRole("main"))
            .queryAllByRole("checkbox")
            .map((box) => box.getAttribute("aria-label"))
        ).toEqual(names.map((name) => `Mark ${name} as done`))
      );

    await screen.findByRole("heading", { name: "Pay rent" });
    await expectTasks("Pay rent", "Buy milk");
    await user.click(screen.getByRole("radio", { name: "Week" }));
    await expectTasks("Pay rent");
    await click("Next week");
    await expectTasks();
    screen.getByText("No tasks in this week");
    await user.click(screen.getByRole("radio", { name: "Month" }));
    await click("Next month");
    await expectTasks("Ski trip");

    // A selected day only narrows the month down, and the arrows let go of it.
    await click("Friday 20 February, has tasks");
    expect(router.state.location.search).toBe("?date=2099-02-20");
    await click("Friday 20 February, has tasks");
    expect(router.state.location.search).toBe("?shown=2099-02-20");
    await click("Friday 20 February, has tasks");
    await click("Previous month");
    await expectTasks("Pay rent", "Buy milk");

    // Offered in other months and weeks only.
    expect(screen.queryByRole("button", { name: "Back to today" })).toBeNull();
    await user.click(screen.getByRole("radio", { name: "Week" }));
    await click("Next week");
    await click("Back to today");
    await expectTasks("Pay rent");
    expect(router.state.location.search).toBe("?view=week");
    expect(screen.queryByRole("button", { name: "Back to today" })).toBeNull();
  });

  it("marks a ticked task as done when leaving for the settings", async () => {
    let tasks = [makeTask("Walk the duck")];
    const api = fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: tasks } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
      "PUT /tasks/Walk the duck/mark-done": () => {
        tasks = [];
        return { status: 200 };
      },
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(
      await screen.findByRole("checkbox", {
        name: "Mark Walk the duck as done",
      })
    );
    await chooseInAccountMenu(user, "Settings");

    await screen.findByRole("heading", { name: "Settings" });
    await waitFor(() =>
      expect(api.count("PUT /tasks/Walk the duck/mark-done")).toBe(1)
    );
  });

  it("sends ticked tasks one at a time", async () => {
    let tasks = [makeTask("One"), makeTask("Two"), makeTask("Three")];
    let open = 0;
    let mostOpen = 0;
    const markDone = (name: string) => async () => {
      open += 1;
      mostOpen = Math.max(mostOpen, open);
      await new Promise((resolve) => setTimeout(resolve, 20));
      open -= 1;
      tasks = tasks.filter(({ _id }) => _id !== name);
      return { status: 200 };
    };
    fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: tasks } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
      "PUT /tasks/One/mark-done": markDone("One"),
      "PUT /tasks/Two/mark-done": markDone("Two"),
      "PUT /tasks/Three/mark-done": markDone("Three"),
      "DELETE /users/logout": () => ({ status: 200 }),
    });
    const user = userEvent.setup();
    const router = renderApp();

    for (const checkbox of await screen.findAllByRole("checkbox")) {
      await user.click(checkbox);
    }
    await chooseInAccountMenu(user, "Log out");

    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(tasks).toEqual([]);
    expect(mostOpen).toBe(1);
  });

  it("tells the server in time about a task that is almost due", async () => {
    const task = {
      ...makeTask("Walk the duck"),
      date: new Date(Date.now() + 1000).toISOString(),
    };
    let tasks = [task];
    const api = fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: tasks } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
      "PUT /tasks/Walk the duck/mark-done": () => {
        tasks = [];
        return { status: 200 };
      },
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole("checkbox"));
    await waitFor(
      () => expect(api.count("PUT /tasks/Walk the duck/mark-done")).toBe(1),
      { timeout: 400 }
    );
  });

  it("doesn't show a finished task again after a visit to the settings", async () => {
    let tasks = [makeTask("Walk the duck"), makeTask("Feed the duck")];
    const api = fakeApi({
      "GET /tasks": async () => {
        const data = tasks;
        // Slow, so that a list from before would be on screen for a while.
        await new Promise((resolve) => setTimeout(resolve, 150));
        return { status: 200, data: { data } };
      },
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
      "PUT /tasks/Walk the duck/mark-done": () => {
        tasks = tasks.slice(1);
        return { status: 200 };
      },
    });
    const user = userEvent.setup();
    renderApp();

    const name = "Mark Walk the duck as done";
    await user.click(await screen.findByRole("checkbox", { name }));
    await chooseInAccountMenu(user, "Settings");
    await waitFor(() =>
      expect(api.count("PUT /tasks/Walk the duck/mark-done")).toBe(1)
    );
    await user.click(screen.getByRole("link", { name: "Tasks" }));

    await screen.findByRole("heading", { name: "Feed the duck" });
    expect(screen.queryByRole("checkbox", { name })).toBeNull();
  });

  it("reads the streak only after the tasks when the user returns", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let streak = 12;
    let isDue = false;
    fakeApi({
      "GET /tasks": async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        if (isDue) streak = 0;
        return { status: 200, data: { data: [makeTask("Walk the duck")] } };
      },
      "GET /metrics/streak": () => ({ status: 200, data: { streak } }),
    });
    renderApp();
    await screen.findByLabelText("Streak: 12");

    isDue = true;
    act(() => focusManager.setFocused(false));
    await act(() => vi.advanceTimersByTimeAsync(31_000));
    act(() => focusManager.setFocused(true));
    await screen.findByLabelText("Streak: 0");
  });

  it("keeps the form open when the layout changes", async () => {
    fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: [] } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole("button", { name: "Add task" }));
    await user.type(screen.getByLabelText("Task description"), "Walk");
    act(() => startMatching("(min-width: 48rem)"));

    expect(
      screen.getByLabelText<HTMLInputElement>("Task description").value
    ).toBe("Walk");
  });

  it.each([
    ["starts a new task on the selected day", "2099-03-04", "2099-03-04T09:00"],
    ["starts a new task now when the selected day is over", "2020-03-04", null],
  ])("%s", async (_name, day, expected) => {
    fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: [] } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
    });
    const user = userEvent.setup();
    renderApp(`/?date=${day}`);

    await user.click(await screen.findByRole("button", { name: "Add task" }));
    const getValue = (label: string) =>
      screen.getByLabelText<HTMLInputElement>(label).value;
    const date = `${getValue("Date")}T${getValue("Time")}`;
    if (expected) expect(date).toBe(expected);
    else expect(Math.abs(Date.parse(date) - Date.now())).toBeLessThan(120_000);
  });

  it("can undo a tick while the form is open", async () => {
    const api = fakeApi({
      "GET /tasks": () => ({
        status: 200,
        data: { data: [makeTask("Walk the duck")] },
      }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Add task" }));
    await user.type(screen.getByLabelText("Task description"), "Feed");
    await user.click(screen.getByText("Undo"));

    expect(
      screen.getByLabelText<HTMLInputElement>("Task description").value
    ).toBe("Feed");
    await user.keyboard("{Escape}");
    await screen.findByRole("checkbox", { name: "Mark Walk the duck as done" });
    expect(api.count("PUT /tasks/Walk the duck/mark-done")).toBe(0);
  });

  it("says so when a task can't be saved offline", async () => {
    fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: [makeTask("Walk the duck")] } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
      "PUT /task/Walk the duck": (config) => {
        throw new AxiosError("Network Error", "ERR_NETWORK", config);
      },
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(
      await screen.findByRole("button", { name: "Edit Walk the duck" })
    );
    act(() => onlineManager.setOnline(false));
    const dialog = within(screen.getByRole("dialog"));
    await user.click(dialog.getByRole("button", { name: "Save changes" }));

    await screen.findByText(/Can't reach the server/);
    await dialog.findByRole("button", { name: "Save changes" });
  });
});

describe("navigation", () => {
  // Missing in jsdom.
  const scrollIntoView = vi.fn();
  beforeEach(() => {
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  const TABLET = "(min-width: 48rem)";
  const DESKTOP = "(min-width: 64rem)";
  const MARK_DONE = "PUT /tasks/Walk the duck/mark-done";

  /** Saving works from the given attempt on. */
  const openWith = ({ savesFrom = 1, path = "/" } = {}) => {
    let tasks = [makeTask("Walk the duck")];
    const added: unknown[] = [];
    const api = fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: tasks } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
      [MARK_DONE]: () => {
        if (api.count(MARK_DONE) < savesFrom) return { status: 500 };
        tasks = [];
        return { status: 200 };
      },
      "POST /task": ({ data }) => {
        added.push(JSON.parse(data));
        return { status: 201 };
      },
      "DELETE /users/logout": () => ({ status: 200 }),
    });
    return { api, added, user: userEvent.setup(), router: renderApp(path) };
  };

  const tickAndLogOut = async (user: UserEvent) => {
    await user.click(await screen.findByRole("checkbox"));
    await chooseInAccountMenu(user, "Log out");
  };

  it.each([
    ["phones", []],
    ["tablets", [TABLET]],
    ["desktops", [TABLET, DESKTOP]],
  ])("shows the open page on %s, and stays in place", async (_name, queries) => {
    queries.forEach(startMatching);
    const { user } = openWith();
    const pages = await screen.findByRole("navigation", { name: "Pages" });
    const link = within(pages).getByRole("link", { name: "Tasks" });
    expect(link.getAttribute("aria-current")).toBe("page");

    await chooseInAccountMenu(user, "Settings");
    await screen.findByRole("heading", { name: "Settings" });
    expect(link.isConnected).toBe(true);
    expect(link.getAttribute("aria-current")).toBeNull();
    await user.click(link);
    await screen.findByRole("heading", { name: "Upcoming" });
  });

  it("swaps the calendar in the sidebar for the settings", async () => {
    [TABLET, DESKTOP].forEach(startMatching);
    const { user } = openWith();
    await screen.findByRole("region", { name: "Filter by day" });
    await chooseInAccountMenu(user, "Settings");
    const sections = await screen.findByRole("navigation", { name: "Settings" });
    expect(within(sections).getAllByRole("link")).toHaveLength(6);
    expect(screen.queryByRole("region", { name: "Filter by day" })).toBeNull();
  });

  it("adds a task from any page on phones", async () => {
    const { user, added } = openWith({ path: "/settings" });
    await user.click(await screen.findByRole("button", { name: "Add task" }));
    await user.type(screen.getByLabelText("Task description"), "Swim");
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Add task" })
    );
    await screen.findByText("Task added successfully!");
    expect(added).toHaveLength(1);
  });

  it("names the account, but does without when it can't be loaded", async () => {
    const { user } = openWith();
    await screen.findByRole("button", { name: "Account, Dana" });
    await openAccountMenu(user);
    within(screen.getByRole("menu")).getByText("dana@example.com");
    cleanup();

    fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: [] } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
      "GET /users/me": () => ({ status: 404 }),
      "DELETE /users/logout": () => ({ status: 200 }),
    });
    const router = renderApp();
    await screen.findByText("No pending tasks!");
    await chooseInAccountMenu(user, "Log out");
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
  });

  it("says that it is saving, and can't be closed meanwhile", async () => {
    let finish = () => {};
    const api = fakeApi({
      "GET /tasks": () => ({
        status: 200,
        data: { data: [makeTask("Walk the duck")] },
      }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
      [MARK_DONE]: () =>
        new Promise((resolve) => {
          finish = () => resolve({ status: 200 });
        }),
      "DELETE /users/logout": () => ({ status: 200 }),
    });
    const user = userEvent.setup();
    const router = renderApp();
    await tickAndLogOut(user);

    await screen.findByText("Saving your changes");
    await user.keyboard("{Escape}");
    screen.getByText("Saving your changes");
    expect(api.count("DELETE /users/logout")).toBe(0);
    finish();
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
  });

  it("can try again when saving fails", async () => {
    const { api, user, router } = openWith({ savesFrom: 2 });
    await tickAndLogOut(user);
    await screen.findByText("Couldn't save your changes");
    screen.getByText("1 task would come back as not done.");
    // Or the menu could be above the screen.
    expect(scrollIntoView).toHaveBeenCalled();
    expect(api.count("DELETE /users/logout")).toBe(0);

    await user.click(screen.getByRole("menuitem", { name: "Try again" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(api.count(MARK_DONE)).toBe(2);
    expect(api.count("DELETE /users/logout")).toBe(1);
  });

  it("can log out anyway when saving fails", async () => {
    const { api, user, router } = openWith({ savesFrom: Infinity });
    await tickAndLogOut(user);
    await user.click(
      await screen.findByRole("menuitem", { name: "Log out anyway" })
    );
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(api.count(MARK_DONE)).toBe(1);
  });

  it("brings the task back when staying after that", async () => {
    const { api, user } = openWith({ savesFrom: Infinity });
    await tickAndLogOut(user);
    await screen.findByText("Couldn't save your changes");
    await waitFor(() => expect(screen.queryByText("Undo")).toBeNull());
    await user.keyboard("{Escape}");

    const checkbox = await screen.findByRole("checkbox", {
      name: "Mark Walk the duck as done",
    });
    expect(checkbox.ariaChecked).toBe("false");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(api.count("DELETE /users/logout")).toBe(0);
    // It is too late for that, so it isn't offered again.
    expect(screen.queryByText("Undo")).toBeNull();
  });

  it("waits for ticked tasks in the settings too", async () => {
    const { api, user, router } = openWith({ savesFrom: 2 });
    await user.click(await screen.findByRole("checkbox"));
    await chooseInAccountMenu(user, "Settings");
    // Failed outside of logging out, so the task is back on the list.
    await waitFor(() => expect(api.count(MARK_DONE)).toBe(1));
    await user.click(screen.getByRole("link", { name: "Tasks" }));
    await user.click(
      await screen.findByRole("checkbox", { name: "Mark Walk the duck as done" })
    );
    await chooseInAccountMenu(user, "Settings");
    await user.click(await screen.findByRole("button", { name: "Log out" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    const routes = api.calls.map(({ route }) => route);
    expect(routes.indexOf("DELETE /users/logout")).toBeGreaterThan(
      routes.lastIndexOf(MARK_DONE)
    );
  });
});

describe("notes", () => {
  const openWith = (task: Partial<Task>) => {
    let saved = { ...makeTask("Kitchen"), ...task };
    fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: [saved] } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
      "PUT /task/Kitchen": ({ data }) => {
        saved = { ...saved, ...JSON.parse(data) };
        return { status: 200 };
      },
    });
    renderApp();
    return userEvent.setup();
  };

  it("open and close below the task", async () => {
    const user = openWith({ notes: "- call <b>Sam</b>\n- see https://a.com/b." });
    const title = await screen.findByRole("button", { name: "Kitchen, notes" });
    expect(title.getAttribute("aria-expanded")).toBe("false");
    await user.click(title);
    expect(title.getAttribute("aria-expanded")).toBe("true");

    const notes = within(screen.getByRole("region", { name: "Notes for Kitchen" }));
    notes.getByText(/- call <b>Sam<\/b>/);
    expect(notes.getByRole("link").getAttribute("href")).toBe("https://a.com/b");

    await user.keyboard("{Escape}");
    expect(title.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(title);
  });

  it("can be changed from where they are read, and cleared", async () => {
    const user = openWith({ notes: "Call Sam" });
    await user.click(
      await screen.findByRole("button", { name: "Kitchen, notes" })
    );
    await user.click(screen.getByRole("button", { name: "Edit notes" }));
    const field = screen.getByLabelText<HTMLTextAreaElement>("Notes (optional)");
    expect(document.activeElement).toBe(field);
    await user.type(field, " today", { initialSelectionStart: 8 });
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText("Call Sam today");

    await user.click(screen.getByRole("button", { name: "Edit Kitchen" }));
    await user.clear(screen.getByLabelText("Notes (optional)"));
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: /, notes/ })).toBeNull()
    );
    screen.getByRole("heading", { name: "Kitchen" });
  });

  it("don't get cut off when they are too long", async () => {
    const user = openWith({});
    await user.click(await screen.findByRole("button", { name: "Edit Kitchen" }));
    fireEvent.change(screen.getByLabelText("Notes (optional)"), {
      target: { value: "x".repeat(5001) },
    });
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText("Notes can be up to 5,000 characters.");
  });
});

describe("tasks from Google Calendar", () => {
  const link = "https://calendar.google.com/e1";
  const openWith = (googleEvent: Partial<GoogleEvent>, canReply = true) => {
    let event: GoogleEvent = { link, ...googleEvent };
    const replies: unknown[] = [];
    fakeApi({
      "GET /tasks": () => ({
        status: 200,
        data: { data: [{ ...makeTask("Dentist"), googleEvent: event, notes: "Bring card" }] },
      }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
      "PUT /calendar/replies/Dentist": ({ data }) => {
        if (!canReply) return { status: 409, data: { error: "Not allowed" } };
        const { reply } = JSON.parse(data);
        replies.push(reply);
        event = { ...event, reply };
        return { status: 200 };
      },
    });
    renderApp();
    return { user: userEvent.setup(), replies };
  };

  it("can be ticked and deleted, but are edited in Google", async () => {
    const { user } = openWith({ startsAt: "2099-01-01T08:30:00.000Z" });
    await screen.findByAltText("From Google Calendar");
    expect(screen.getByLabelText("Mark Dentist as done")).toBeTruthy();
    expect(screen.queryByText("To-Do")).toBeNull();
    expect(screen.queryByLabelText("Edit Dentist")).toBeNull();
    expect(
      screen
        .getByLabelText("Edit Dentist in Google Calendar")
        .getAttribute("href")
    ).toBe(link);
    const time = (date: string) => format(new Date(date), "h:mm aaa");
    screen.getByText(time("2099-01-01T08:30:00Z"));
    screen.getByText(`to ${time("2099-01-01T09:00:30Z")}`);

    await user.click(screen.getByRole("button", { name: "Dentist, notes" }));
    expect(
      screen.getByRole("link", { name: "Edit in Google" }).getAttribute("href")
    ).toBe(link);
    expect(screen.queryByRole("button", { name: "Edit notes" })).toBeNull();

    await user.click(screen.getByLabelText("Delete Dentist"));
    await screen.findByText(/Its event stays in Google Calendar/);
  });

  it("can be invites, which are answered first", async () => {
    const { user, replies } = openWith({ organizer: "Sam Lee", reply: "needsAction" });
    await screen.findByText("From Sam Lee");
    expect(screen.queryByRole("checkbox")).toBeNull();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));

    await click("Maybe");
    await screen.findByLabelText("Mark Dentist as done");
    await click("Change reply to Dentist");
    await click("Accept");
    await click("Decline Dentist");
    await screen.findByText("Declined");
    expect(screen.queryByRole("checkbox")).toBeNull();
    await click("Undo decline of Dentist");
    await screen.findByRole("button", { name: "Accept" });
    await waitFor(() =>
      expect(replies).toEqual(["tentative", "accepted", "declined", "needsAction"])
    );
  });

  it("takes an answer back that couldn't be sent", async () => {
    const { user } = openWith({ organizer: "Sam Lee", reply: "needsAction" }, false);
    await user.click(await screen.findByRole("button", { name: "Accept" }));
    await screen.findByText("Not allowed");
    await screen.findByRole("button", { name: "Accept" });
  });
});

describe("filter bar", () => {
  const open = async (path = "/") => {
    fakeApi({
      "GET /tasks": () => ({
        status: 200,
        data: {
          data: [
            makeTask("Stretch"),
            { ...makeTask("Water the plants"), status: "check-in" },
            { ...makeTask("Review"), googleEvent: { link: "https://a.com" } },
          ],
        },
      }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
    });
    const user = userEvent.setup();
    const router = renderApp(path);
    await screen.findByRole("button", { name: /^Sort/ });
    return { router, user };
  };
  const expectTasks = (...names: string[]) =>
    waitFor(() =>
      expect(
        screen
          .queryAllByRole("checkbox", { name: /as done/ })
          .map((box) => box.getAttribute("aria-label"))
      ).toEqual(names.map((name) => `Mark ${name} as done`))
    );

  it("shows the chosen kinds of tasks, but only once asked to", async () => {
    startMatching("(min-width: 48rem)");
    const { router, user } = await open();
    await user.click(screen.getByRole("button", { name: "Filter" }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Check-In" }));
    await user.click(
      screen.getByRole("menuitemcheckbox", { name: "Google events" })
    );
    expect(router.state.location.search).toBe("");
    await user.click(screen.getByRole("menuitem", { name: "Show" }));

    await expectTasks("Water the plants", "Review");
    expect(new URLSearchParams(router.state.location.search).get("only")).toBe(
      "check-in,google"
    );
    const trigger = screen.getByRole("button", {
      name: "2 filters: Check-In, Google events",
    });
    await user.click(screen.getByRole("button", { name: "Clear filter" }));
    await expectTasks("Stretch", "Water the plants", "Review");
    expect(document.activeElement).toBe(trigger);
  });

  it("forgets choices that weren't shown, and clears the others", async () => {
    const { user } = await open("/?only=check-in");
    await expectTasks("Water the plants");
    const trigger = screen.getByRole("button", { name: "Filter: Check-In" });
    const isChecked = (name: string) =>
      screen
        .getByRole("menuitemcheckbox", { name })
        .getAttribute("aria-checked");

    await user.click(trigger);
    await user.click(screen.getByRole("menuitemcheckbox", { name: "To-Do" }));
    expect(isChecked("To-Do")).toBe("true");
    await user.keyboard("{Escape}");
    await expectTasks("Water the plants");

    await user.click(trigger);
    expect(isChecked("To-Do")).toBe("false");
    expect(isChecked("Check-In")).toBe("true");
    await user.click(screen.getByRole("menuitem", { name: "Clear" }));
    await expectTasks("Stretch", "Water the plants", "Review");
  });

  it("offers to clear a filter that nothing matches", async () => {
    const { user } = await open("/?only=overdue");
    await screen.findByText("No matching tasks");
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await expectTasks("Stretch", "Water the plants", "Review");
  });

  it.each([["phones", false], ["larger screens", true]])(
    "keeps the focus when selecting begins and ends on %s",
    async (_name, isLarge) => {
      if (isLarge) startMatching("(min-width: 48rem)");
      const { user } = await open();
      await user.click(screen.getByRole("button", { name: "Select tasks" }));
      const stop = screen.getByRole("button", { name: "Stop selecting" });
      expect(document.activeElement).toBe(stop);
      await waitFor(() =>
        expect(screen.queryByRole("button", { name: /^Sort/ })).toBeNull()
      );
      for (const name of ["Done", "Move", "Delete"]) {
        expect(
          screen.getByRole<HTMLButtonElement>("button", { name }).disabled
        ).toBe(true);
      }

      await user.click(stop);
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Select tasks" })
      );
      expect(screen.queryByRole("button", { name: "Stop selecting" })).toBeNull();
    }
  );
});

describe("selecting several tasks", () => {
  /** A server that does as it is told, except for the tasks in `stuck`. */
  const open = async (
    tasks: Task[],
    { path = "/", stuck = [] as string[] } = {}
  ) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let streak = 4;
    const requests: { action: string; tasks: { id: string; date?: string }[] }[] = [];
    const api = fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: tasks } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak } }),
      "POST /tasks/bulk": ({ data }) => {
        const request = JSON.parse(data);
        requests.push(request);
        const items = new Map<string, { date?: string }>(
          request.tasks
            .filter(({ id }: { id: string }) => !stuck.includes(id))
            .map((item: { id: string }) => [item.id, item])
        );
        if (request.action === "complete") streak += items.size;
        tasks =
          request.action === "move"
            ? tasks.map((task) => ({ ...task, ...items.get(task._id) }))
            : tasks.filter(({ _id }) => !items.has(_id));
        return { status: 200, data: { data: { changedIds: [...items.keys()] } } };
      },
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderApp(path);
    await user.click(await screen.findByRole("button", { name: "Select tasks" }));
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    const select = (name: string) =>
      user.click(screen.getByRole("checkbox", { name: `Select ${name}` }));
    return { api, requests, user, click, select };
  };
  const ids = (request: { tasks: { id: string }[] }) =>
    request.tasks.map(({ id }) => id);

  it("completes them together, with one undo", async () => {
    const { requests, click, select } = await open(
      ["One", "Two", "Three"].map(makeTask)
    );
    expect(screen.queryByRole("checkbox", { name: /as done/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete One" })).toBeNull();
    await select("One");
    await select("Two");
    screen.getByText("2 selected");
    await click("Done");

    await screen.findByText("Completing 2 tasks");
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Two" })).toBeNull()
    );
    await click("Undo");
    await screen.findByRole("checkbox", { name: "Mark Two as done" });
    await act(() => vi.advanceTimersByTimeAsync(6000));
    expect(requests).toEqual([]);

    await click("Select tasks");
    await click("Select all");
    await click("Done");
    await act(() => vi.advanceTimersByTimeAsync(5000));
    await screen.findByLabelText("Streak: 7");
    await screen.findByText("3 tasks marked as done");
    expect(requests.map(ids)).toEqual([["One", "Two", "Three"]]);
  });

  it("deletes them after asking once, and says which ones failed", async () => {
    const { requests, click, user, select } = await open(
      ["One", "Two", "Three"].map(makeTask),
      { stuck: ["Two"] }
    );
    await click("Select all");
    await select("Three");
    await click("Delete");
    const dialog = within(screen.getByRole("alertdialog"));
    dialog.getByRole("heading", { name: "Delete 2 tasks" });
    expect(requests).toEqual([]);
    await user.click(dialog.getByRole("button", { name: "Delete" }));

    await screen.findByText("1 task deleted");
    await screen.findByText("1 task couldn't be deleted");
    expect(requests.map(ids)).toEqual([["One", "Two"]]);
    await screen.findByRole("checkbox", { name: "Mark Two as done" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("moves them to another day at their own time, but not events", async () => {
    const { requests, click, user } = await open([
      { ...makeTask("Late"), date: "2098-12-30T09:15:00" },
      { ...makeTask("Early"), date: "2099-01-01T07:00:00" },
      { ...makeTask("Event"), googleEvent: { link: "https://a.com" } },
    ]);
    await click("Select all");
    await click("Move");
    const dialog = within(screen.getByRole("dialog"));
    dialog.getByText(/1 task from Google Calendar can only be moved there/);
    expect(
      dialog.getByRole<HTMLButtonElement>("button", { name: "Move" }).disabled
    ).toBe(true);
    await user.click(dialog.getByRole("button", { name: /^Saturday 3 January/ }));
    await user.click(dialog.getByRole("button", { name: "Move" }));

    await screen.findByText("2 tasks moved");
    expect(requests[0].tasks).toEqual([
      { id: "Late", date: new Date("2099-01-03T09:15:00").toISOString() },
      { id: "Early", date: new Date("2099-01-03T07:00:00").toISOString() },
    ]);
  });

  it("covers every page of a search, and leaves open invites out", async () => {
    const tasks = Array.from({ length: 120 }, (_, index) =>
      makeTask(`Duck ${index}`)
    );
    const { requests, click } = await open(
      [
        ...tasks,
        makeTask("Other"),
        {
          ...makeTask("Duck party"),
          googleEvent: { link: "https://a.com", organizer: "Sam", reply: "needsAction" },
        },
      ],
      { path: "/?q=duck" }
    );
    await click("Select all");
    screen.getByText("120 selected");
    await click("Done");
    await act(() => vi.advanceTimersByTimeAsync(5000));

    // The server takes 100 at a time.
    await screen.findByText("120 tasks marked as done");
    expect(requests.map((request) => request.tasks.length)).toEqual([100, 20]);
    expect(requests.flatMap(ids)).not.toContain("Other");
    expect(requests.flatMap(ids)).not.toContain("Duck party");
  });
});
