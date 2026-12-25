import { SquarePen } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/icon-button";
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

export function UpdateTaskDialog({ task }: { task: Task }) {
  const [isOpen, setIsOpen] = useState(false);
  const updateTask = useUpdateTask(task._id);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <IconButton label="Update this task">
          <SquarePen />
        </IconButton>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Task</DialogTitle>
          <DialogDescription>
            Change the description, due date or nature of the task.
          </DialogDescription>
        </DialogHeader>
        <TaskForm
          task={task}
          submitLabel="Update Task"
          pendingLabel="Updating..."
          isPending={updateTask.isPending}
          onSubmit={(input) =>
            updateTask.mutate(input, { onSuccess: () => setIsOpen(false) })
          }
        />
      </DialogContent>
    </Dialog>
  );
}
