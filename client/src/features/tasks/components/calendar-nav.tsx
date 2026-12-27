import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface CalendarNavProps {
  title: string;
  /** What the arrows move by. */
  unit: "week" | "month";
  onStep: (amount: 1 | -1) => void;
  /** Goes next to the arrows. */
  children?: ReactNode;
}

/** Title of a calendar, with arrows to the previous and next week or month. */
export function CalendarNav({ title, unit, onStep, children }: CalendarNavProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 aria-live="polite" className="font-semibold tabular-nums">
        {title}
      </h2>
      <div className="-mr-3 flex text-muted-foreground">
        {children}
        <Button
          variant="ghost"
          size="icon-xl"
          aria-label={`Previous ${unit}`}
          onClick={() => onStep(-1)}
        >
          <ChevronLeft strokeWidth={1.75} />
        </Button>
        <Button
          variant="ghost"
          size="icon-xl"
          aria-label={`Next ${unit}`}
          onClick={() => onStep(1)}
        >
          <ChevronRight strokeWidth={1.75} />
        </Button>
      </div>
    </div>
  );
}
