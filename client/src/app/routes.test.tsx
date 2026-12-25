import {
  focusManager,
  onlineManager,
  QueryClientProvider,
} from "@tanstack/react-query";
import {
  act,
  cleanup,
  configure,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Task } from "@/features/tasks/types";
import { ThemeProvider } from "@/features/theme/theme-provider";
import { makeAccount } from "@/test/fake-account";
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

afterEach(() => {
  cleanup();
  localStorage.clear();
  matchingQueries.clear();
  onlineManager.setOnline(true);
  focusManager.setFocused(undefined);
  vi.useRealTimers();
});

const makeTask = (description: string): Task => ({
  _id: description,
  description,
  date: "2099-01-01T09:00:30.000Z",
  status: "to-do",
  isOverdue: false,
});

/** The settings pages can't open without it. */
const getAccount = () => ({ status: 200, data: { user: makeAccount() } });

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
    await user.click(screen.getByRole("button", { name: "Log out" }));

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
        date: "2099-01-01T09:00:30.000Z",
        status: "to-do",
      },
    ]);
  });

  it("switches to the dark theme and remembers it", async () => {
    fakeApi({
      "GET /users/me": getAccount,
      "GET /tasks": () => ({ status: 200, data: { data: [] } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole("link", { name: "Settings" }));
    await user.click(await screen.findByRole("radio", { name: "Dark" }));

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("tasker:theme")).toBe("dark");
  });

  it("puts each day under its own heading only in date order", async () => {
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
      "Thursday 1 Jan 2099",
      expect.stringContaining("Pay rent"),
      expect.stringContaining("Zip files"),
      "Friday 2 Jan 2099",
      expect.stringContaining("Buy milk"),
    ]);

    cleanup();
    renderApp("/?sort=alphabetical");
    await screen.findByRole("heading", { name: "Pay rent" });
    expect(getRows()).toHaveLength(3);
  });

  it("marks a ticked task as done when leaving for the settings", async () => {
    let tasks = [makeTask("Walk the duck")];
    const api = fakeApi({
      "GET /users/me": getAccount,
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
    await user.click(screen.getByRole("link", { name: "Settings" }));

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
    await user.click(screen.getByRole("button", { name: "Log out" }));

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
      "GET /users/me": getAccount,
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
    await user.click(screen.getByRole("link", { name: "Settings" }));
    await waitFor(() =>
      expect(api.count("PUT /tasks/Walk the duck/mark-done")).toBe(1)
    );
    await user.click(screen.getByRole("link", { name: "Back to tasks" }));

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

describe("tasks from Google Calendar", () => {
  it("can be ticked and deleted, but are edited in Google", async () => {
    const link = "https://calendar.google.com/e1";
    fakeApi({
      "GET /tasks": () => ({
        status: 200,
        data: { data: [{ ...makeTask("Dentist"), googleEvent: { link } }] },
      }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
    });
    const user = userEvent.setup();
    renderApp();

    await screen.findByAltText("From Google Calendar");
    expect(screen.getByLabelText("Mark Dentist as done")).toBeTruthy();
    expect(screen.queryByLabelText("Edit Dentist")).toBeNull();
    expect(
      screen
        .getByLabelText("Edit Dentist in Google Calendar")
        .getAttribute("href")
    ).toBe(link);

    await user.click(screen.getByLabelText("Delete Dentist"));
    await screen.findByText(/Its event stays in Google Calendar/);
  });
});
