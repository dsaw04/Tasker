import { Plus } from "lucide-react";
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
import { useCreateTask } from "../api";
import { TaskForm } from "./task-form";

export function CreateTaskDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const createTask = useCreateTask();

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <IconButton label="Add a task">
          <Plus />
        </IconButton>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a New Task</DialogTitle>
          <DialogDescription>
            Describe the task and choose when it is due.
          </DialogDescription>
        </DialogHeader>
        <TaskForm
          submitLabel="Add Task"
          pendingLabel="Adding..."
          isPending={createTask.isPending}
          onSubmit={(input) =>
            createTask.mutate(input, { onSuccess: () => setIsOpen(false) })
          }
        />
      </DialogContent>
    </Dialog>
  );
}
