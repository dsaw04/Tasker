import { QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { createQueryClient } from "@/app/query-client";
import { streakQuery } from "../api";
import { StreakDisplay } from "./streak-display";

afterEach(cleanup);

it("celebrates a higher streak, but not opening the page or a reset", async () => {
  const queryClient = createQueryClient(() => {});
  const setStreak = (streak: number) =>
    act(async () => {
      queryClient.setQueryData(streakQuery.queryKey, streak);
      // Lets the query tell the component.
      await new Promise((resolve) => setTimeout(resolve));
    });
  await setStreak(4);
  render(
    <QueryClientProvider client={queryClient}>
      <StreakDisplay />
    </QueryClientProvider>
  );
  screen.getByLabelText("Streak: 4");
  expect(screen.queryByText(/^\+/)).toBeNull();

  await setStreak(5);
  screen.getByLabelText("Streak: 5");
  screen.getByText("+1");

  // Tasks that are finished together arrive as one change.
  await setStreak(8);
  screen.getByText("+3");
  expect(screen.queryByText("+1")).toBeNull();

  await setStreak(0);
  screen.getByLabelText("Streak: 0");
  expect(screen.queryByText(/^\+/)).toBeNull();
});
