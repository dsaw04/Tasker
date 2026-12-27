import { RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/icon-button";
import { getDueDay } from "@/features/tasks/calendar-days";
import { useDeletePastTask, useRestoreTask } from "../api";
import {
  getDaysLeft,
  getDeletionLabel,
  type PastTask,
  type Retention,
} from "../past-tasks";
import { SettingsDialog } from "./settings-dialog";

interface PastTaskRowProps {
  task: PastTask;
  retention: Retention;
}

export function PastTaskRow({ task, retention }: PastTaskRowProps) {
  const restoreTask = useRestoreTask(task);
  const deleteTask = useDeletePastTask(task);
  // Also once it succeeded, while the row moves out of the list.
  const isLeaving = [restoreTask, deleteTask].some(
    ({ isPending, isSuccess }) => isPending || isSuccess
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const closedDay = getDueDay(new Date(task.closedAt), Date.now());
  const deletionLabel = getDeletionLabel(getDaysLeft(task, retention));

  return (
    <div className="flex items-center gap-3 py-3 md:min-h-19">
      <div className="flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-center md:gap-3">
        <div className="flex items-baseline gap-2 text-sm/5 md:w-28 md:flex-none md:flex-col md:gap-0">
          <span className="font-semibold md:text-base/[23px]">
            {closedDay.title}
          </span>
          <span className="text-muted-foreground">{closedDay.detail}</span>
        </div>
        <h2 className="min-w-0 flex-1 text-base/[23px] font-medium text-pretty wrap-anywhere md:text-[17px]/6">
          {task.description}
        </h2>
        {deletionLabel && (
          <span className="flex-none text-sm/5 text-muted-foreground tabular-nums">
            {deletionLabel}
          </span>
        )}
      </div>
      <div className="-mr-3 flex flex-none text-muted-foreground md:mr-0">
        <IconButton
          variant="ghost"
          size="icon-xl"
          label={`Restore ${task.description}`}
          tooltip="Restore"
          disabled={isLeaving}
          onClick={() => restoreTask.mutate()}
        >
          <RotateCcw className="size-4.5" strokeWidth={1.75} />
        </IconButton>
        <IconButton
          variant="ghost"
          size="icon-xl"
          label={`Permanently delete ${task.description}`}
          tooltip="Delete now"
          disabled={isLeaving}
          onClick={() => setIsDeleting(true)}
        >
          <Trash2 className="size-4.5" strokeWidth={1.75} />
        </IconButton>
      </div>
      <SettingsDialog
        isOpen={isDeleting}
        onOpenChange={setIsDeleting}
        title="Delete permanently?"
        description={
          <>
            <strong className="font-medium wrap-anywhere text-foreground">
              {task.description}
            </strong>{" "}
            will be gone for good. You can't undo this.
          </>
        }
        confirmLabel="Delete"
        isDestructive
        onConfirm={() => deleteTask.mutate()}
      />
    </div>
  );
}
