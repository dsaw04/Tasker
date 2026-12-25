import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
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
        <Button
          size="xl"
          className="group/add hover:bg-primary-hover active:scale-[0.98] max-md:h-13 max-md:flex-1"
        >
          <Plus
            strokeWidth={1.75}
            className="transition-transform duration-300 group-hover/add:rotate-90"
          />
          Add task
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a task</DialogTitle>
          <DialogDescription>
            Describe the task and choose when it is due.
          </DialogDescription>
        </DialogHeader>
        <TaskForm
          submitLabel="Add task"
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
