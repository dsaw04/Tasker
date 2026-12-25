import { addWeeks, format, isToday } from "date-fns";
import { motion } from "motion/react";
import { SlideOnChange } from "@/components/slide-on-change";
import { Toggle } from "@/components/ui/toggle";
import { toDayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  getDayLabel,
  getWeekDays,
  getWeekStart,
  TODAY_CLASSES,
  type DayFilterProps,
} from "../calendar-days";
import { CalendarNav } from "./calendar-nav";
import { TodayButton } from "./today-button";

const SWIPE_DISTANCE = 40;

/** One week at a time, for phones and tablets. */
export function WeekStrip({
  taskDays,
  selectedDay,
  onSelect,
  shownDay,
  onShow,
}: DayFilterProps) {
  const step = (amount: number) => onShow(addWeeks(shownDay, amount));

  return (
    <section
      aria-label="Filter by day"
      className="flex flex-none flex-col gap-1 overflow-x-hidden border-b px-5 pt-2 pb-3.5 md:gap-2 md:px-10 md:pt-4 md:pb-5"
    >
      <CalendarNav
        title={format(shownDay, "MMMM yyyy")}
        unit="week"
        onStep={step}
      >
        {/* Short, so that the month still fits on the smallest phones. */}
        <TodayButton
          view="week"
          shownDay={shownDay}
          onShow={onShow}
          label="Today"
        />
      </CalendarNav>
      <motion.div
        className="touch-pan-y"
        onPanEnd={(event, { offset }) => {
          if (
            event.pointerType === "touch" &&
            Math.abs(offset.x) > SWIPE_DISTANCE &&
            Math.abs(offset.x) > Math.abs(offset.y)
          ) {
            step(offset.x < 0 ? 1 : -1);
          }
        }}
      >
        <SlideOnChange
          value={getWeekStart(shownDay).getTime()}
          className="-mx-2 grid grid-cols-7 gap-0.5 md:mx-0 md:gap-1.5"
        >
          {getWeekDays(shownDay).map((date) => {
            const day = toDayKey(date);
            const isSelected = day === selectedDay;
            const hasTasks = taskDays.has(day);

            return (
              <Toggle
                key={day}
                pressed={isSelected}
                onPressedChange={(isPressed) =>
                  onSelect(isPressed ? day : null)
                }
                aria-label={getDayLabel(date, hasTasks)}
                className={cn(
                  "relative isolate h-17 min-w-0 flex-col gap-1.25 rounded-[10px] px-0 aria-pressed:bg-transparent data-[state=on]:bg-transparent md:h-19",
                  isSelected
                    ? "text-primary-foreground hover:text-primary-foreground"
                    : isToday(date) && TODAY_CLASSES
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="week-strip-selection"
                    className="absolute inset-0 -z-10 bg-primary"
                    style={{ borderRadius: 10 }}
                  />
                )}
                <span
                  className={cn(
                    "text-[13px]/4 font-normal",
                    !isSelected && "text-muted-foreground"
                  )}
                >
                  {format(date, "EEE")}
                </span>
                <span className="text-[17px]/5 font-semibold tabular-nums md:text-[19px]/5">
                  {format(date, "d")}
                  <span className="text-[11px] font-medium md:text-[13px]">
                    {format(date, "do").replace(/\d+/, "")}
                  </span>
                </span>
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    hasTasks && (isSelected ? "bg-primary-foreground" : "bg-highlight")
                  )}
                />
              </Toggle>
            );
          })}
        </SlideOnChange>
      </motion.div>
    </section>
  );
}
