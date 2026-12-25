import { QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  configure,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { subDays } from "date-fns";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "@/app/query-client";
import { createRoutes } from "@/app/routes";
import { ThemeProvider } from "@/features/theme/theme-provider";
import { makeAccount } from "@/test/fake-account";
import { fakeApi } from "@/test/fake-api";
import type {
  CalendarConnection,
  GoogleCalendar,
} from "@/features/calendar/types";
import type { Account } from "./api";
import type { PastTask } from "./past-tasks";
import { getDeviceTimeZone } from "./time-zones";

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
  Element.prototype.scrollIntoView = () => {};
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
});
afterEach(cleanup);

const makePastTask = (
  description: string,
  daysAgo: number,
  outcome: PastTask["outcome"] = "completed"
): PastTask => ({
  id: description,
  description,
  status: "to-do",
  outcome,
  closedAt: subDays(new Date(), daysAgo).toISOString(),
});

/** A server that remembers what it is told. */
const openSettings = (
  changes: Partial<Account> = {},
  {
    path = "/settings",
    pastTasks = [] as PastTask[],
    failsToSave = false,
    calendar = { state: "off" } as CalendarConnection,
  } = {}
) => {
  let account = makeAccount(changes);
  const bodies: Record<string, unknown[]> = {};
  const save = (name: string, apply: (body: never) => void) =>
    ({ data }: { data?: string }) => {
      const body = data && JSON.parse(data);
      (bodies[name] ??= []).push(body);
      if (failsToSave) return { status: 500 };
      apply(body as never);
      return { status: 200, data: { user: account } };
    };

  const api = fakeApi({
    "GET /tasks": () => ({ status: 200, data: { data: [] } }),
    "GET /metrics/streak": () => ({ status: 200, data: { streak: 4 } }),
    "GET /users/me": () => ({ status: 200, data: { user: account } }),
    "GET /calendar": () => ({ status: 200, data: { calendar } }),
    "POST /calendar/connect": () => ({ status: 200, data: { url: "#google" } }),
    "PATCH /calendar": save("syncing", ({ isSyncing }: { isSyncing: boolean }) => {
      calendar = { ...calendar, isSyncing } as CalendarConnection;
    }),
    "PATCH /calendar/calendars": save("choice", (choice: GoogleCalendar) => {
      if (calendar.state === "off") return;
      calendar = {
        ...calendar,
        calendars: calendar.calendars.map((item) =>
          item.id === choice.id ? { ...item, ...choice } : item
        ),
      };
    }),
    "DELETE /calendar": () => {
      calendar = { state: "off" };
      return { status: 200 };
    },
    "GET /past-tasks": () => ({ status: 200, data: { data: pastTasks } }),
    "PATCH /users/me": save("name", ({ name }: { name: string }) => {
      account = { ...account, name };
    }),
    "PATCH /users/me/settings": save(
      "settings",
      ({ dailyEmail, ...rest }: Account["settings"]) => {
        const { settings } = account;
        account = {
          ...account,
          settings: {
            ...settings,
            ...rest,
            dailyEmail: { ...settings.dailyEmail, ...dailyEmail },
          },
        };
      }
    ),
    "PUT /users/me/password": ({ data }) => {
      const body = JSON.parse(data);
      (bodies.password ??= []).push(body);
      if (account.hasPassword && body.currentPassword !== "Right1!!") {
        return {
          status: 400,
          data: { error: "Current password is incorrect." },
        };
      }
      account = { ...account, hasPassword: true };
      return { status: 200 };
    },
    "DELETE /users/me": () => ({ status: 200 }),
    "POST /past-tasks/Water plants/restore": () => {
      pastTasks = pastTasks.filter(({ id }) => id !== "Water plants");
      return { status: 200 };
    },
    "DELETE /past-tasks/Water plants": () => {
      pastTasks = pastTasks.filter(({ id }) => id !== "Water plants");
      return { status: 200 };
    },
  });

  const queryClient = createQueryClient(() => {});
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
  return { api, bodies, router, user: userEvent.setup() };
};

describe("profile", () => {
  it("saves a new name", async () => {
    const { user, bodies } = openSettings();

    const input = await screen.findByRole("textbox", { name: "Name" });
    await user.clear(input);
    await user.type(input, " Robin {Enter}");

    await screen.findByText("Robin");
    expect(bodies.name).toEqual([{ name: "Robin" }]);
    screen.getByText("dana@example.com");
    screen.getByText("Member since 2nd Jan 2026");
  });
});

describe("notifications", () => {
  it("saves the time once, on leaving the field", async () => {
    const { bodies } = openSettings();

    const input = await screen.findByLabelText<HTMLInputElement>(
      "Send daily email at"
    );
    fireEvent.change(input, { target: { value: "02:00" } });
    fireEvent.change(input, { target: { value: "21:30" } });
    expect(bodies.settings).toBeUndefined();
    fireEvent.blur(input);

    await waitFor(() =>
      expect(bodies.settings).toEqual([{ dailyEmail: { time: "21:30" } }])
    );
    expect(input.value).toBe("21:30");
  });

  it("tells the server the device's time zone when it has none", async () => {
    const { bodies } = openSettings({
      settings: {
        taskRetention: "month",
        dailyEmail: { isEnabled: true, time: "08:00", timeZone: null },
      },
    });

    await waitFor(() =>
      expect(bodies.settings).toEqual([
        { dailyEmail: { timeZone: getDeviceTimeZone() } },
      ])
    );
  });

  it("switches back when it can't be saved", async () => {
    const { user } = openSettings({}, { failsToSave: true });

    const toggle = await screen.findByRole("switch", { name: "Daily email" });
    await user.click(toggle);

    await screen.findByText(/Something went wrong/);
    expect(toggle.ariaChecked).toBe("true");
  });

  it("is off for guests, whose address is made up", async () => {
    openSettings({ role: "guest", email: "guest_1@example.com" });

    const toggle = await screen.findByRole<HTMLButtonElement>("switch", {
      name: "Daily email",
    });
    expect([toggle.disabled, toggle.ariaChecked]).toEqual([true, "false"]);
    expect(screen.queryByText(/guest_1/)).toBeNull();
    expect(screen.queryByRole("button", { name: /password/ })).toBeNull();
  });
});

describe("retention", () => {
  it("only counts tasks that are too old, and saves once confirmed", async () => {
    const { user, bodies } = openSettings(
      {},
      { pastTasks: [makePastTask("Old", 9), makePastTask("New", 2)] }
    );
    const select = await screen.findByRole<HTMLSelectElement>("combobox", {
      name: "Permanently delete completed and deleted tasks",
    });

    await user.selectOptions(select, "never");
    await waitFor(() => expect(select.value).toBe("never"));

    await user.selectOptions(select, "week");
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(select.value).toBe("never");

    await user.selectOptions(select, "week");
    await user.click(
      await screen.findByRole("button", { name: "Delete 1 task" })
    );
    await waitFor(() => expect(select.value).toBe("week"));
    expect(bodies.settings).toEqual([
      { taskRetention: "never" },
      { taskRetention: "week" },
    ]);
  });
});

describe("password", () => {
  const fillIn = async (
    user: ReturnType<typeof userEvent.setup>,
    dialog: ReturnType<typeof within>
  ) => {
    await user.type(dialog.getByLabelText("New password"), "Another2@");
    await user.type(dialog.getByLabelText("Confirm new password"), "Another2@");
  };

  it("stays open when the current one is wrong", async () => {
    const { user } = openSettings();
    await user.click(
      await screen.findByRole("button", { name: "Change password" })
    );
    const dialog = within(screen.getByRole("dialog"));
    const current = dialog.getByLabelText("Current password");
    await fillIn(user, dialog);

    await user.type(current, "Wrong");
    await user.click(dialog.getByRole("button", { name: "Change password" }));
    await screen.findByText("Current password is incorrect.");

    await user.clear(current);
    await user.type(current, "Right1!!");
    await user.click(dialog.getByRole("button", { name: "Change password" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("sets a first one for someone who logs in with GitHub", async () => {
    const { user, bodies } = openSettings({
      hasPassword: false,
      providers: ["github"],
    });
    await screen.findByText("You log in with GitHub.");
    await user.click(screen.getByRole("button", { name: "Set a password" }));
    const dialog = within(screen.getByRole("dialog"));
    await fillIn(user, dialog);
    await user.click(dialog.getByRole("button", { name: "Set password" }));

    await screen.findByRole("button", { name: "Change password" });
    expect(bodies.password).toEqual([{ password: "Another2@" }]);
  });
});

describe("Google Calendar", () => {
  const connected: CalendarConnection = {
    state: "on",
    email: "dana@gmail.com",
    isSyncing: true,
    lastSyncedAt: new Date(Date.now() - 2 * 60_000).toISOString(),
    calendars: [
      { id: "a", name: "Personal", isShown: true },
      { id: "b", name: "Birthdays", isShown: false },
    ],
  };

  it("leaves for Google's page to connect", async () => {
    const { api, user } = openSettings();
    await user.click(await screen.findByRole("button", { name: "Connect" }));
    await screen.findByText("Finish signing in with Google.");
    expect(api.count("POST /calendar/connect")).toBe(1);
    await waitFor(() => expect(window.location.hash).toBe("#google"));
    window.location.hash = "";
  });

  it("asks to try again when access was denied", async () => {
    openSettings({}, { path: "/settings?calendar=denied" });
    await screen.findByText("Tasker needs calendar access");
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("says so once connected, and only once", async () => {
    const { router } = openSettings(
      {},
      { path: "/settings?calendar=connected#google-calendar", calendar: connected }
    );
    await screen.findByText("Google Calendar connected");
    await screen.findByText("Last synced 2 minutes ago");
    await waitFor(() =>
      expect(router.state.location).toMatchObject({
        search: "",
        hash: "#google-calendar",
      })
    );
  });

  it("turns syncing off, and disconnects", async () => {
    const { bodies, user } = openSettings({}, { calendar: connected });
    await user.click(
      await screen.findByRole("switch", { name: "Sync with Google Calendar" })
    );
    await screen.findByText("Sync is turned off");
    expect(bodies.syncing).toEqual([{ isSyncing: false }]);

    await user.click(screen.getByRole("button", { name: "Disconnect" }));
    const dialog = within(await screen.findByRole("alertdialog"));
    await user.click(dialog.getByRole("button", { name: "Disconnect" }));
    await screen.findByText("Not connected");
  });

  it("chooses which calendars to show", async () => {
    const { bodies, user } = openSettings({}, { calendar: connected });
    const getBox = (name: string) => screen.findByRole("checkbox", { name });
    expect((await getBox("Personal")).ariaChecked).toBe("true");
    await user.click(await getBox("Personal"));
    await user.click(await getBox("Birthdays"));
    await waitFor(() =>
      expect(bodies.choice).toEqual([
        { id: "a", isShown: false },
        { id: "b", isShown: true },
      ])
    );
    expect((await getBox("Personal")).ariaChecked).toBe("false");
    expect((await getBox("Birthdays")).ariaChecked).toBe("true");
  });

  it("offers to reconnect once the access has expired", async () => {
    openSettings({}, { calendar: { ...connected, state: "expired" } });
    await screen.findByRole("button", { name: "Reconnect" });
    expect(screen.getByRole("button", { name: "Disconnect" })).toBeTruthy();
  });

  it("isn't there for guests", async () => {
    openSettings({ role: "guest" });
    await screen.findByText("Not available for guests");
    expect(screen.queryByRole("button", { name: "Connect" })).toBeNull();
  });
});

describe("deleting the account", () => {
  it.each([
    ["the email address", {}, "dana@example.com"],
    ["the name without one", { email: null }, "Dana"],
  ])("asks for %s first", async (_name, changes, confirmation) => {
    const { user, api, router } = openSettings(changes);
    await user.click(
      await screen.findByRole("button", { name: "Delete account" })
    );
    const dialog = within(screen.getByRole("alertdialog"));
    const confirm = dialog.getByRole<HTMLButtonElement>("button", {
      name: "Delete account",
    });
    expect(confirm.disabled).toBe(true);

    await user.type(
      dialog.getByLabelText(`Type ${confirmation} to confirm`),
      confirmation
    );
    await user.click(confirm);

    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(api.count("DELETE /users/me")).toBe(1);
  });
});

describe("past tasks", () => {
  const pastTasks = [
    makePastTask("Water plants", 1),
    makePastTask("Pay rent", 3),
    makePastTask("Old booking", 2, "deleted"),
  ];
  const open = () =>
    openSettings({}, { path: "/settings/past-tasks", pastTasks });

  it("restores a task and refreshes the list it returns to", async () => {
    const { user, api } = open();
    const button = await screen.findByRole("button", {
      name: "Restore Water plants",
    });
    expect(screen.queryByText("Old booking")).toBeNull();
    const before = api.count("GET /tasks");
    await user.click(button);

    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "Water plants" })
      ).toBeNull()
    );
    screen.getByRole("heading", { name: "Pay rent" });
    expect(api.count("POST /past-tasks/Water plants/restore")).toBe(1);
    await waitFor(() =>
      expect(api.count("GET /tasks")).toBeGreaterThan(before)
    );
  });

  it("permanently deletes a task only after asking", async () => {
    const { user, api } = open();
    await user.click(
      await screen.findByRole("button", {
        name: "Permanently delete Water plants",
      })
    );
    expect(api.count("DELETE /past-tasks/Water plants")).toBe(0);
    await user.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() =>
      expect(api.count("DELETE /past-tasks/Water plants")).toBe(1)
    );
  });
});
