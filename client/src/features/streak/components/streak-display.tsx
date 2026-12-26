import { useQuery } from "@tanstack/react-query";
import { Flame } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { streakQuery } from "../api";

/** The flame changes colour as the streak grows. */
const getFlameColor = (streak: number) => {
  if (streak < 100) return "text-highlight";
  if (streak < 500) return "text-red-600";
  return "text-blue-600";
};

export function StreakDisplay() {
  const { data: streak, error, refetch } = useQuery(streakQuery);

  if (streak !== undefined) {
    return (
      <div
        className="relative flex items-center gap-1.5 text-[17px] font-semibold tabular-nums"
        role="img"
        aria-label={`Streak: ${streak}`}
      >
        {/* Keyed by the streak, so both animate again when it changes. */}
        <motion.span
          key={streak}
          className="origin-bottom"
          initial={{ scale: 1.6, rotate: -14 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 11 }}
        >
          <Flame
            className={cn("size-5", getFlameColor(streak))}
            strokeWidth={1.9}
          />
        </motion.span>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={streak}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
          >
            {streak}
          </motion.span>
        </AnimatePresence>
      </div>
    );
  }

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
