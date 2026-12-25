import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, expect, it, vi } from "vitest";
import { createQueryClient } from "@/app/query-client";
import { ThemeProvider } from "@/features/theme/theme-provider";
import { makeAccount } from "@/test/fake-account";
import { accountQuery } from "./api";
import SettingsPage from "./settings-page";

vi.mock("./previews", () => ({ SHOWS_PREVIEWS: false }));
vi.stubGlobal("matchMedia", () => ({
  matches: false,
  addEventListener() {},
  removeEventListener() {},
}));
afterEach(cleanup);

it("hides the Google Calendar mockup outside of development", () => {
  const router = createMemoryRouter([{ path: "/", Component: SettingsPage }]);
  const queryClient = createQueryClient(() => {});
  queryClient.setQueryData(accountQuery.queryKey, makeAccount());
  render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  );

  const headings = screen.getAllByRole("heading", { level: 2 });
  expect(headings.map(({ textContent }) => textContent)).toEqual([
    "Profile",
    "Appearance",
    "Tasks",
    "Notifications",
    "Account",
  ]);
  expect(screen.getByRole("button", { name: "Log out" })).toBeTruthy();
  expect(screen.queryByText(/alex/i)).toBeNull();
});
