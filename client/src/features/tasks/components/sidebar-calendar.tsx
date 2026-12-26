import { addMonths, addWeeks, format } from "date-fns";
import { motion } from "motion/react";
import { SegmentedControl } from "@/components/segmented-control";
import { getWeekLabel, type DayFilterProps } from "../calendar-days";
import type { CalendarView } from "../task-view";
import { CalendarNav } from "./calendar-nav";
import { MonthCalendar } from "./month-calendar";
import { TodayButton } from "./today-button";
import { WeekCalendar } from "./week-calendar";

const VIEWS = [
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
] as const;

export interface SidebarCalendarProps extends DayFilterProps {
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
}

export function SidebarCalendar({
  view,
  onViewChange,
  ...dayFilter
}: SidebarCalendarProps) {
  const { shownDay, onShow } = dayFilter;
  const isMonth = view === "month";

  return (
    <section aria-label="Filter by day" className="mt-9 mb-6 flex flex-col gap-4">
      <SegmentedControl
        label="Calendar view"
        options={VIEWS}
        value={view}
        onChange={onViewChange}
      />
      <div className="flex flex-col gap-1.5">
        <CalendarNav
          title={
            isMonth ? format(shownDay, "MMMM yyyy") : getWeekLabel(shownDay)
          }
          unit={view}
          onStep={(amount) =>
            onShow((isMonth ? addMonths : addWeeks)(shownDay, amount))
          }
        />
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {isMonth ? (
            <MonthCalendar {...dayFilter} />
          ) : (
            <WeekCalendar {...dayFilter} />
          )}
        </motion.div>
        {/* Not next to the arrows, as the name of a week can fill that line. */}
        <TodayButton
          view={view}
          shownDay={shownDay}
          onShow={onShow}
          className="-mx-3 self-start"
        />
      </div>
    </section>
  );
}
