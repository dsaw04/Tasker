import { format, isSameDay } from "date-fns";
import type { Task } from "../types";

const TIME = "h:mm aaa";

/** When a task is due or, for a Google event, from when to when it is. */
export function TaskTime({ task }: { task: Task }) {
  const end = new Date(task.date);
  const { googleEvent } = task;
  const start = googleEvent?.startsAt ? new Date(googleEvent.startsAt) : null;
  // The start of an event over several days would look like one of today.
  const hasStart = start && isSameDay(start, end) && start < end;
  const isSameHalf = start && format(start, "aaa") === format(end, "aaa");

  return (
    <div className="flex items-center gap-1.5 text-sm/5 text-muted-foreground tabular-nums md:absolute md:top-1/2 md:right-0 md:w-24 md:-translate-y-1/2 md:flex-wrap md:justify-end md:gap-y-0 md:text-base/[23px]">
      {googleEvent && (
        <img
          src="/assets/google-color.svg"
          alt="From Google Calendar"
          title="From Google Calendar"
          className="size-3.5 flex-none"
        />
      )}
      {hasStart ? (
        <>
          <span className="md:hidden">
            {format(start, isSameHalf ? "h:mm" : TIME)} to {format(end, TIME)}
          </span>
          <span className="max-md:hidden">{format(start, TIME)}</span>
          <span className="w-full text-right text-sm/5 max-md:hidden">
            to {format(end, TIME)}
          </span>
        </>
      ) : (
        <time dateTime={task.date}>{format(end, TIME)}</time>
      )}
    </div>
  );
}
