import { Checkbox } from "@/components/ui/checkbox";
import { useShowCalendar } from "@/features/calendar/api";
import type { GoogleCalendar } from "@/features/calendar/types";

/** Chooses which Google calendars turn into tasks. */
export function CalendarChoices({ calendars }: { calendars: GoogleCalendar[] }) {
  const showCalendar = useShowCalendar();

  return (
    <fieldset className="border-t pt-3.5 pb-2.5">
      <legend className="float-left w-full text-base/[23px] font-medium">
        Calendars to show in Tasker
      </legend>
      <div className="clear-both flex flex-col pt-1.5">
        {calendars.map(({ id, name, isShown }) => (
          <label
            key={id}
            className="flex min-h-11 cursor-pointer items-center gap-3 text-base/[23px] wrap-anywhere"
          >
            <Checkbox
              className="size-5 [&_svg]:size-4"
              checked={isShown}
              onCheckedChange={(checked) =>
                showCalendar.mutate({ id, isShown: checked === true })
              }
            />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
