import { addMonths, format } from "date-fns";
import { CalendarArrowUp } from "lucide-react";
import { LayoutGroup } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { moveToDay } from "@/lib/dates";
import { useMoveTasks } from "../api";
import { getInitialDay } from "../calendar-days";
import { countTasks } from "../task-view";
import type { Task } from "../types";
import { CalendarNav } from "./calendar-nav";
import { MonthCalendar } from "./month-calendar";

const NO_DAYS = new Set<string>();

interface MoveTasksDialogProps {
  tasks: Task[];
  /** For the button that opens it. */
  className?: string;
  onMoved: () => void;
}

/** Picks another day for tasks, which keep their time. */
export function MoveTasksDialog({
  tasks,
  className,
  onMoved,
}: MoveTasksDialogProps) {
  // Events can only be moved in Google.
  const movableTasks = tasks.filter(({ googleEvent }) => !googleEvent);
  const eventCount = tasks.length - movableTasks.length;
  const moveTasks = useMoveTasks(movableTasks, onMoved);
  const [isOpen, setIsOpen] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [shownDay, setShownDay] = useState(() => new Date());

  const isTooLate = (day: Date) =>
    movableTasks.some(({ date }) => moveToDay(date, day) < new Date());

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(isOpen) => {
        setIsOpen(isOpen);
        if (!isOpen) return;
        setDay(null);
        setShownDay(new Date());
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="xl"
          className={className}
          disabled={movableTasks.length === 0}
        >
          <CalendarArrowUp className="size-4.5" strokeWidth={1.75} />
          Move
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-100">
        <DialogHeader>
          <DialogTitle>Move {countTasks(movableTasks.length)}</DialogTitle>
          <DialogDescription>
            Choose another day. The time stays the same.
            {eventCount > 0 &&
              ` ${countTasks(eventCount)} from Google Calendar can only be moved there.`}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <CalendarNav
            title={format(shownDay, "MMMM yyyy")}
            unit="month"
            onStep={(amount) => setShownDay(addMonths(shownDay, amount))}
          />
          {/* Or its selected day would be the same one as in the sidebar. */}
          <LayoutGroup id="move-tasks">
            <MonthCalendar
              taskDays={NO_DAYS}
              selectedDay={day}
              onSelect={setDay}
              shownDay={shownDay}
              onShow={setShownDay}
              isDisabled={isTooLate}
            />
          </LayoutGroup>
          {isTooLate(new Date()) && (
            <p className="text-sm/5 text-muted-foreground">
              Not today, as{" "}
              {movableTasks.length === 1 ? "its time" : "the time of some"} has
              passed.
            </p>
          )}
        </div>
        <DialogFooter className="max-sm:flex-row">
          <DialogClose asChild>
            <Button
              variant="outline"
              size="xl"
              className="border-border-strong hover:bg-surface max-sm:flex-[3]"
            >
              Cancel
            </Button>
          </DialogClose>
          <Button
            size="xl"
            className="hover:bg-primary-hover max-sm:flex-[5]"
            disabled={!day || moveTasks.isPending}
            onClick={() => day && moveTasks.mutate(getInitialDay(day))}
          >
            {moveTasks.isPending ? "Moving..." : "Move"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
