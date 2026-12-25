import { format, isToday } from "date-fns";
import { motion } from "motion/react";
import { Fragment } from "react";
import { SlideOnChange } from "@/components/slide-on-change";
import { Toggle } from "@/components/ui/toggle";
import { toDayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  getDayLabel,
  getNewMonthLabel,
  getWeekDays,
  getWeekStart,
  TODAY_CLASSES,
  type DayFilterProps,
} from "../calendar-days";

interface WeekCalendarProps extends DayFilterProps {
  /** Any day of the week to show. */
  week: Date;
}

/** The days of a week below each other, for the sidebar. */
export function WeekCalendar({
  week,
  taskDays,
  selectedDay,
  onSelect,
}: WeekCalendarProps) {
  return (
    <SlideOnChange
      value={getWeekStart(week).getTime()}
      className="-mx-3.5 flex flex-col gap-0.5"
    >
      {getWeekDays(week).map((date, index) => {
        const day = toDayKey(date);
        const isSelected = day === selectedDay;
        const hasTasks = taskDays.has(day);

        return (
          <Fragment key={day}>
            {index > 0 && date.getDate() === 1 && (
              <div className="flex items-center gap-3 px-3.5 pt-3 pb-1.5 text-[13px]/4 text-muted-foreground">
                {getNewMonthLabel(date)}
                <span className="h-px flex-1 bg-border-strong" />
              </div>
            )}
            <Toggle
              pressed={isSelected}
              onPressedChange={(isPressed) => onSelect(isPressed ? day : null)}
              aria-label={getDayLabel(date, hasTasks)}
              className={cn(
                "relative isolate h-11 w-full justify-start gap-3.5 rounded-[10px] px-3.5 text-base font-normal hover:bg-track aria-pressed:bg-transparent data-[state=on]:bg-transparent",
                isSelected
                  ? "text-primary-foreground hover:text-primary-foreground"
                  : isToday(date) && TODAY_CLASSES
              )}
            >
              {isSelected && (
                <motion.span
                  layoutId="week-calendar-selection"
                  className="absolute inset-0 -z-10 bg-primary"
                  style={{ borderRadius: 10 }}
                />
              )}
              <span className="w-10 text-left font-semibold tabular-nums">
                {format(date, "do")}
              </span>
              <span>{format(date, "EEEE")}</span>
              <span className="ml-auto flex items-center gap-2.5">
                {isToday(date) && (
                  <span className="text-[13px]/4 font-medium">Today</span>
                )}
                {hasTasks && (
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      isSelected ? "bg-primary-foreground" : "bg-highlight"
                    )}
                  />
                )}
              </span>
            </Toggle>
          </Fragment>
        );
      })}
    </SlideOnChange>
  );
}
