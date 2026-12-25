import { QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  configure,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Task } from "@/features/tasks/types";
import { fakeApi } from "@/test/fake-api";
import { createQueryClient } from "./query-client";
import { createRoutes } from "./routes";

// Draws to a canvas, which jsdom doesn't have.
vi.mock("@/features/streak/components/streak-flame", () => ({
  default: () => null,
}));

// Pages are lazy, so the first test also waits for their modules to load.
configure({ asyncUtilTimeout: 4000 });

beforeAll(() => {
  // Missing from jsdom, but used by Radix, sonner and the carousel.
  class FakeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", FakeObserver);
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
});

afterEach(cleanup);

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
      <RouterProvider router={router} />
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

  it("refreshes the list and the streak after marking a task as done", async () => {
    let tasks = [makeTask("Walk the duck"), makeTask("Feed the duck")];
    let streak = 4;
    fakeApi({
      "GET /tasks": () => ({ status: 200, data: { data: tasks } }),
      "GET /metrics/streak": () => ({ status: 200, data: { streak } }),
      "PUT /tasks/Walk the duck/mark-done": () => {
        tasks = tasks.slice(1);
        streak += 1;
        return { status: 200 };
      },
    });
    const user = userEvent.setup();
    renderApp("/?q=walk");

    await screen.findByLabelText("Streak: 4");
    expect(screen.queryByText("Feed the duck")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Mark as done" }));
    await user.click(await screen.findByRole("button", { name: "Mark Done" }));

    await screen.findByText("No matching tasks");
    await screen.findByLabelText("Streak: 5");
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
      await screen.findByRole("button", { name: "Update this task" })
    );
    const dateInput = screen.getByLabelText<HTMLInputElement>("Date and Time");
    expect(new Date(dateInput.value).toISOString()).toBe(
      "2099-01-01T09:00:00.000Z"
    );

    const description = screen.getByLabelText("Task Description");
    await user.clear(description);
    await user.type(description, "Walk both ducks");
    await user.click(screen.getByRole("button", { name: "Update Task" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(updates).toEqual([
      {
        description: "Walk both ducks",
        date: "2099-01-01T09:00:30.000Z",
        status: "to-do",
      },
    ]);
  });
});
