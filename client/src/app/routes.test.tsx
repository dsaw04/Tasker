import { QueryClientProvider } from "@tanstack/react-query";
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
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Task } from "@/features/tasks/types";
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
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

const makeTask = (description: string): Task => ({
  _id: description,
  description,
  date: "2099-01-01T09:00:30.000Z",
  status: "to-do",
  isOverdue: false,
});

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

    await screen.findByRole("heading", { name: "Welcome back," });
    expect(router.state.location.pathname).toBe("/login");
  });

  it("only opens the verification page from within the sign-up flow", async () => {
    fakeApi({});
    const router = renderApp("/verify");

    await screen.findByRole("heading", { name: "Welcome back," });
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

  it("warns before a shorter time deletes past tasks", async () => {
    fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: [] } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
    });
    const user = userEvent.setup();
    renderApp("/settings");

    const select = await screen.findByRole<HTMLSelectElement>("combobox", {
      name: "Permanently delete completed and deleted tasks",
    });
    await user.selectOptions(select, "never");
    expect(select.value).toBe("never");

    await user.selectOptions(select, "week");
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(select.value).toBe("never");

    await user.selectOptions(select, "week");
    await user.click(
      await screen.findByRole("button", { name: /^Delete \d+ tasks$/ })
    );
    expect(select.value).toBe("week");
  });
});
