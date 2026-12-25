import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/features/theme/theme-provider";
import { fakeApi } from "@/test/fake-api";
import { createQueryClient } from "./query-client";
import { createRoutes } from "./routes";

vi.mock("@/features/settings/settings-layout", () => {
  throw new Error("Not found");
});
vi.stubGlobal("matchMedia", () => ({
  matches: false,
  addEventListener() {},
  removeEventListener() {},
}));
afterEach(cleanup);

it("is shown when the code of a page can't be loaded", async () => {
  // Offline, or it would reload to look for a new version.
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  fakeApi({ "GET /tasks": () => ({ status: 200, data: { data: [] } }) });
  const queryClient = createQueryClient(() => {});
  const router = createMemoryRouter(createRoutes(queryClient), {
    initialEntries: ["/settings"],
  });
  render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  );

  await screen.findByText("This page couldn't load", {}, { timeout: 4000 });
  expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
});
