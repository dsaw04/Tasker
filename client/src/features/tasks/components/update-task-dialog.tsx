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
import { TaskForm } from "./task-form";

interface UpdateTaskDialogProps {
  task: Task;
  trigger: ReactNode;
}

export function UpdateTaskDialog({ task, trigger }: UpdateTaskDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const updateTask = useUpdateTask(task._id);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit task</DialogTitle>
          <DialogDescription>
            Change the description, due date or type of the task.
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
