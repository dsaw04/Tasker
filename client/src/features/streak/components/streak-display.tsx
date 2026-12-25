import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-error";
import { streakQuery } from "../api";

// The animation player is large, so it loads separately from the page.
const StreakFlame = lazy(() => import("./streak-flame"));

export function StreakDisplay() {
  const { data: streak, error, refetch } = useQuery(streakQuery);

  if (streak !== undefined) {
    return (
      <div
        className="flex items-center"
        role="img"
        aria-label={`Streak: ${streak}`}
      >
        <div className="size-10">
          <Suspense>
            <StreakFlame streak={streak} />
          </Suspense>
        </div>
        <span className="text-lg font-semibold">{streak}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2">
        <p className="text-sm text-destructive">{getErrorMessage(error)}</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  return null;
}
