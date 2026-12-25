import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { streakQuery } from "../api";
import { BurningFlame } from "./burning-flame";
import { StreakPoints, StreakSparks } from "./streak-gain";

/** The flame changes colour as the streak grows. */
const getFlameColor = (streak: number) => {
  if (streak < 100) return "text-highlight";
  if (streak < 500) return "text-red-600";
  return "text-blue-600";
};

function Streak({ streak }: { streak: number }) {
  const [shown, setShown] = useState({ streak, gain: 0 });
  if (streak !== shown.streak) {
    setShown({ streak, gain: streak - shown.streak });
  }
  // Not when the page opens, or when the streak is reset.
  const hasGained = shown.gain > 0;
  const color = getFlameColor(streak);

  return (
    <div
      className="relative flex items-center gap-1.5 text-[17px] font-semibold tabular-nums"
      role="img"
      aria-label={`Streak: ${streak}`}
    >
      {/* Keyed by the streak, so everything animates again when it changes. */}
      <span key={streak} className={cn("relative", color)}>
        <motion.span
          className="block origin-bottom"
          initial={{ scale: 1.6, rotate: -14 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 11 }}
        >
          <BurningFlame />
        </motion.span>
        {hasGained && <StreakSparks />}
      </span>
      <span className="relative">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={streak}
            className="block"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
          >
            {streak}
          </motion.span>
        </AnimatePresence>
        {hasGained && (
          <StreakPoints key={streak} points={shown.gain} className={color} />
        )}
      </span>
    </div>
  );
}

export function StreakDisplay() {
  const { data: streak, error, refetch } = useQuery(streakQuery);

  if (streak !== undefined) return <Streak streak={streak} />;

  if (error) {
    return (
      <div className="flex items-center gap-2">
        <p className="text-sm text-destructive">{getErrorMessage(error)}</p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  return null;
}
