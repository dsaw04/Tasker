import { Check, Trash2 } from "lucide-react";
import { useDeleteTasks } from "../api";
import { countTasks } from "../task-view";
import type { Task } from "../types";
import { ConfirmDialog } from "./confirm-dialog";
import { MoveTasksDialog } from "./move-tasks-dialog";
import { SelectionAction } from "./selection-action";

interface SelectionActionsProps {
  /** The selected tasks, also those on other pages. */
  tasks: Task[];
  onComplete: () => void;
  /** Called when there is nothing left to do with the selection. */
  onEnd: () => void;
}

/** What to do with the selected tasks. */
export function SelectionActions({
  tasks,
  onComplete,
  onEnd,
}: SelectionActionsProps) {
  const deleteTasks = useDeleteTasks(tasks, onEnd);
  const isEmpty = tasks.length === 0;
  const eventCount = tasks.filter(({ googleEvent }) => googleEvent).length;

  return (
    <div
      role="group"
      aria-label="Actions for the selected tasks"
      className="flex items-center gap-1 max-md:w-full"
    >
      <SelectionAction icon={Check} disabled={isEmpty} onClick={onComplete}>
        Done
      </SelectionAction>
      <MoveTasksDialog tasks={tasks} onMoved={onEnd} />
      <ConfirmDialog
        mutation={deleteTasks}
        title={`Delete ${countTasks(tasks.length)}`}
        description={
          <>
            {tasks.length === 1 ? "It" : "They"} will move to your deleted
            tasks, where you can restore {tasks.length === 1 ? "it" : "them"}{" "}
            from the settings.
            {eventCount > 0 && " Events stay in Google Calendar."}
          </>
        }
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        confirmClassName="bg-destructive hover:bg-destructive/85"
        trigger={
          <SelectionAction icon={Trash2} disabled={isEmpty}>
            Delete
          </SelectionAction>
        }
      />
    </div>
  );
}
