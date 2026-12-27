import { Check, Trash2, X } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { useDeleteTasks } from "../api";
import { countTasks } from "../task-view";
import type { Task } from "../types";
import { ConfirmDialog } from "./confirm-dialog";
import { MoveTasksDialog } from "./move-tasks-dialog";

const ACTION_CLASS =
  "border-border-strong px-3.5 text-[15px] hover:bg-surface max-md:flex-1 max-md:px-2 md:h-10";

interface SelectionBarProps {
  /** The selected tasks, also those on other pages. */
  tasks: Task[];
  /** How many tasks could be selected. */
  maxCount: number;
  onSelectAll: () => void;
  onClear: () => void;
  onComplete: () => void;
  /** Called when there is nothing left to do with the selection. */
  onEnd: () => void;
}

/** What to do with the selected tasks. On phones it replaces the bottom bar. */
export function SelectionBar({
  tasks,
  maxCount,
  onSelectAll,
  onClear,
  onComplete,
  onEnd,
}: SelectionBarProps) {
  const deleteTasks = useDeleteTasks(tasks, onEnd);
  const isEmpty = tasks.length === 0;
  const isAll = !isEmpty && tasks.length === maxCount;
  const eventCount = tasks.filter(({ googleEvent }) => googleEvent).length;

  return (
    <motion.div
      role="group"
      data-selection-bar
      aria-label="Selected tasks"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-none flex-wrap items-center gap-x-1 gap-y-2 max-md:-mx-5 max-md:border-t max-md:px-5 max-md:pt-2 max-md:pb-5 md:mt-4 md:rounded-xl md:border md:bg-surface md:py-2 md:pr-2 md:pl-4"
    >
      <p
        role="status"
        className="text-[15px] font-medium whitespace-nowrap tabular-nums"
      >
        {tasks.length} selected
      </p>
      <Button
        variant="ghost"
        size="xl"
        className="px-3 text-[15px] text-primary tabular-nums hover:text-primary-hover md:h-10"
        disabled={maxCount === 0}
        onClick={isAll ? onClear : onSelectAll}
      >
        {isAll ? "Select none" : `Select all ${maxCount}`}
      </Button>
      <Button
        variant="ghost"
        size="icon-xl"
        aria-label="Stop selecting"
        className="ml-auto text-muted-foreground max-md:-mr-3 md:order-last md:ml-0 md:size-10"
        onClick={onEnd}
      >
        <X strokeWidth={1.75} />
      </Button>
      <div className="flex gap-2 max-md:w-full md:ml-auto">
        <Button
          variant="outline"
          size="xl"
          className={ACTION_CLASS}
          disabled={isEmpty}
          onClick={onComplete}
        >
          <Check className="size-4.5" strokeWidth={1.75} />
          Done
        </Button>
        <MoveTasksDialog
          tasks={tasks}
          className={ACTION_CLASS}
          onMoved={onEnd}
        />
        <ConfirmDialog
          mutation={deleteTasks}
          title={`Delete ${countTasks(tasks.length)}`}
          description={
            <>
              {tasks.length === 1 ? "It" : "They"} will move to your deleted
              tasks, where you can restore{" "}
              {tasks.length === 1 ? "it" : "them"} from the settings.
              {eventCount > 0 && " Events stay in Google Calendar."}
            </>
          }
          confirmLabel="Delete"
          pendingLabel="Deleting..."
          confirmClassName="bg-destructive hover:bg-destructive/85"
          trigger={
            <Button
              variant="outline"
              size="xl"
              className={ACTION_CLASS}
              disabled={isEmpty}
            >
              <Trash2 className="size-4.5" strokeWidth={1.75} />
              Delete
            </Button>
          }
        />
      </div>
    </motion.div>
  );
}
