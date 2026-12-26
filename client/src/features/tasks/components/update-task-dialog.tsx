import { useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useUpdateTask } from "../api";
import type { Task } from "../types";
import { NOTES_ID, TaskForm } from "./task-form";

interface UpdateTaskDialogProps {
  task: Task;
  /** Puts the cursor at the end of the notes, instead of in the first field. */
  startsWithNotes?: boolean;
  trigger: ReactNode;
}

const focusNotes = (event: Event) => {
  const notes = document.getElementById(NOTES_ID) as HTMLTextAreaElement;
  event.preventDefault();
  notes.focus();
  notes.setSelectionRange(notes.value.length, notes.value.length);
};

export function UpdateTaskDialog({
  task,
  startsWithNotes = false,
  trigger,
}: UpdateTaskDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const updateTask = useUpdateTask(task._id);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        onOpenAutoFocus={startsWithNotes ? focusNotes : undefined}
      >
        <DialogHeader>
          <DialogTitle>Edit task</DialogTitle>
          <DialogDescription className="sr-only">
            Change the description, notes, due date or type of the task.
          </DialogDescription>
        </DialogHeader>
        <TaskForm
          task={task}
          submitLabel="Save changes"
          pendingLabel="Saving..."
          isPending={updateTask.isPending}
          onSubmit={(input) =>
            updateTask.mutate(input, { onSuccess: () => setIsOpen(false) })
          }
        />
      </DialogContent>
    </Dialog>
  );
}
