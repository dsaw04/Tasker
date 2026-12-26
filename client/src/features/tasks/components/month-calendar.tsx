import { startOfMonth } from "date-fns";
import { motion } from "motion/react";
import type { ComponentProps } from "react";
import type { DayButton, Root } from "react-day-picker";
import { SlideOnChange } from "@/components/slide-on-change";
import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import { toDayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  getDayLabel,
  getInitialDay,
  TODAY_CLASSES,
  type DayFilterProps,
} from "../calendar-days";

/** `Calendar` creates its own on each render, which would remount every day. */
function CalendarRoot({ rootRef, ...props }: ComponentProps<typeof Root>) {
  return <div data-slot="calendar" ref={rootRef} {...props} />;
}

function MonthDayButton({
  children,
  ...props
}: ComponentProps<typeof DayButton>) {
  const { selected, today, outside, hasTasks } = props.modifiers;

  return (
    <CalendarDayButton
      {...props}
      className={cn(
        "size-10 min-w-0 rounded-full text-[15px] tabular-nums hover:bg-track data-[selected-single=true]:bg-transparent group-data-[focused=true]/day:not-focus-visible:ring-0 [&>span]:opacity-100",
        outside && "text-muted-foreground",
        today && !selected && TODAY_CLASSES,
        selected &&
          "font-semibold text-primary-foreground hover:text-primary-foreground"
      )}
    >
      {selected && (
        <motion.span
          // Per month, so it doesn't fly across while the grid slides.
          layoutId={`month-selection-${props.day.displayMonth.getTime()}`}
          className="absolute inset-0 -z-10 bg-primary"
          style={{ borderRadius: 20 }}
        />
      )}
      {children}
      {hasTasks && (
        <span
          className={cn(
            "absolute bottom-1.25 left-1/2 size-1 -translate-x-1/2 rounded-full",
            selected ? "bg-primary-foreground" : "bg-highlight"
          )}
        />
      )}
    </CalendarDayButton>
  );
}

const COMPONENTS = { Root: CalendarRoot, DayButton: MonthDayButton };

const CLASS_NAMES = {
  month: "flex w-full flex-col",
  month_caption: "sr-only",
  weekday: "flex-1 text-[13px]/6 font-normal text-muted-foreground",
  week: "mt-0.5 flex w-full first:mt-1",
  day: "group/day flex flex-1 justify-center p-0",
  today: "",
  outside: "",
  // The buttons fade themselves.
  disabled: "",
};

interface MonthCalendarProps extends DayFilterProps {
  isDisabled?: (day: Date) => boolean;
}

export function MonthCalendar({
  taskDays,
  selectedDay,
  onSelect,
  shownDay,
  onShow,
  isDisabled,
}: MonthCalendarProps) {
  return (
    <SlideOnChange value={startOfMonth(shownDay).getTime()} className="-mx-2">
      <Calendar
        mode="single"
        weekStartsOn={1}
        hideNavigation
        month={shownDay}
        onMonthChange={onShow}
        selected={selectedDay ? getInitialDay(selectedDay) : undefined}
        onSelect={(date) => onSelect(date ? toDayKey(date) : null)}
        disabled={isDisabled}
        modifiers={{ hasTasks: (date) => taskDays.has(toDayKey(date)) }}
        labels={{
          labelDayButton: (date) =>
            getDayLabel(date, taskDays.has(toDayKey(date))),
        }}
        components={COMPONENTS}
        classNames={CLASS_NAMES}
        className="w-full bg-transparent p-0"
      />
    </SlideOnChange>
  );
}
