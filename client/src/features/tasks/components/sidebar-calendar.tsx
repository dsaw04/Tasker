import { addMonths, addWeeks, format } from "date-fns";
import { motion } from "motion/react";
import { useState } from "react";
import { SegmentedControl } from "@/components/segmented-control";
import {
  getInitialDay,
  getWeekLabel,
  type DayFilterProps,
} from "../calendar-days";
import { CalendarNav } from "./calendar-nav";
import { MonthCalendar } from "./month-calendar";
import { WeekCalendar } from "./week-calendar";

const VIEWS = [
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
] as const;

type View = (typeof VIEWS)[number]["value"];

export function SidebarCalendar(props: DayFilterProps) {
  const [view, setView] = useState<View>("month");
  const [shownDay, setShownDay] = useState(() =>
    getInitialDay(props.selectedDay)
  );
  const isMonth = view === "month";

  const dayFilter: DayFilterProps = {
    ...props,
    onSelect: (day) => {
      // Switching between month and week then stays at the selected day.
      if (day) setShownDay(getInitialDay(day));
      props.onSelect(day);
    },
  };

  return (
    <section aria-label="Filter by day" className="mt-9 mb-6 flex flex-col gap-4">
      <SegmentedControl
        label="Calendar view"
        options={VIEWS}
        value={view}
        onChange={setView}
      />
      <div className="flex flex-col gap-1.5">
        <CalendarNav
          title={
            isMonth ? format(shownDay, "MMMM yyyy") : getWeekLabel(shownDay)
          }
          unit={view}
          onStep={(amount) =>
            setShownDay((isMonth ? addMonths : addWeeks)(shownDay, amount))
          }
        />
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {isMonth ? (
            <MonthCalendar
              month={shownDay}
              onMonthChange={setShownDay}
              {...dayFilter}
            />
          ) : (
            <WeekCalendar week={shownDay} {...dayFilter} />
          )}
        </motion.div>
      </div>
    </section>
  );
}
