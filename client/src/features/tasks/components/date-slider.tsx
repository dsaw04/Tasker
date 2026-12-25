import { addDays, format, isToday, startOfWeek } from "date-fns";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Toggle } from "@/components/ui/toggle";
import { toDayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

const WEEK_COUNT = 4;

const getWeeks = () => {
  const start = startOfWeek(new Date(), { weekStartsOn: 1 });
  return Array.from({ length: WEEK_COUNT }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day))
  );
};

interface DateSliderProps {
  /** Days that have at least one task, as `yyyy-MM-dd`. */
  taskDays: Set<string>;
  selectedDay: string | null;
  onSelect: (day: string | null) => void;
}

export function DateSlider({
  taskDays,
  selectedDay,
  onSelect,
}: DateSliderProps) {
  return (
    <Carousel className="mx-10" aria-label="Filter by day">
      <CarouselContent>
        {getWeeks().map((week) => (
          <CarouselItem key={toDayKey(week[0])} className="flex gap-1">
            {week.map((date) => {
              const day = toDayKey(date);

              return (
                <Toggle
                  key={day}
                  pressed={day === selectedDay}
                  onPressedChange={(isPressed) =>
                    onSelect(isPressed ? day : null)
                  }
                  aria-label={format(date, "EEEE d MMMM")}
                  className={cn(
                    "h-auto min-w-0 flex-1 flex-col px-1 py-1.5 aria-pressed:bg-green-50 aria-pressed:text-highlight data-[state=on]:bg-green-50",
                    isToday(date) &&
                      "bg-orange-100 aria-pressed:bg-orange-100 data-[state=on]:bg-orange-100"
                  )}
                >
                  <span className="text-xs font-normal">
                    {format(date, "EEE")}
                  </span>
                  <span
                    className={cn(
                      taskDays.has(day) &&
                        "underline decoration-highlight decoration-2 underline-offset-4"
                    )}
                  >
                    {format(date, "d")}
                  </span>
                </Toggle>
              );
            })}
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious className="-left-10" />
      <CarouselNext className="-right-10" />
    </Carousel>
  );
}
