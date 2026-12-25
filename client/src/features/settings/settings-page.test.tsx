import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, expect, it, vi } from "vitest";
import { createQueryClient } from "@/app/query-client";
import { ThemeProvider } from "@/features/theme/theme-provider";
import SettingsPage from "./settings-page";

vi.mock("./previews", () => ({ SHOWS_PREVIEWS: false }));
vi.stubGlobal("matchMedia", () => ({
  matches: false,
  addEventListener() {},
  removeEventListener() {},
}));
afterEach(cleanup);

it("only has the settings that work outside of development", () => {
  const router = createMemoryRouter([{ path: "/", Component: SettingsPage }]);
  render(
    <QueryClientProvider client={createQueryClient(() => {})}>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  );

  const headings = screen.getAllByRole("heading", { level: 2 });
  expect(headings.map(({ textContent }) => textContent)).toEqual([
    "Appearance",
    "Tasks",
    "Account",
  ]);
  expect(screen.getByRole("button", { name: "Log out" })).toBeTruthy();
  expect(screen.queryByText(/alex/i)).toBeNull();
  expect(screen.queryByText(/delete/i)).toBeNull();
});
