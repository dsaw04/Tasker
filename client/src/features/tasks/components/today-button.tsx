import { isWithinInterval } from "date-fns";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getPeriod, type DayFilterProps } from "../calendar-days";
import type { CalendarView } from "../task-view";

interface TodayButtonProps extends Pick<DayFilterProps, "shownDay" | "onShow"> {
  view: CalendarView;
  label?: string;
  className?: string;
}

/** Leads back to the month or week of today. Hidden while that is shown. */
export function TodayButton({
  view,
  shownDay,
  onShow,
  label = "Back to today",
  className,
}: TodayButtonProps) {
  if (isWithinInterval(new Date(), getPeriod(view, shownDay))) return null;

  return (
    <Button
      variant="ghost"
      size="xl"
      className={cn(
        "animate-in px-3 text-[15px] text-primary fade-in-0 hover:text-primary-hover",
        className
      )}
      onClick={() => onShow(new Date())}
    >
      {label}
    </Button>
  );
}
