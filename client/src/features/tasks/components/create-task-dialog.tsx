import { Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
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

/** Opens the dialog of the `CreateTaskDialog` around it. */
export function CreateTaskButton() {
  return (
    <DialogTrigger asChild>
      <Button
        size="xl"
        className="group/add hover:bg-primary-hover active:scale-[0.98]"
      >
        <Plus
          strokeWidth={1.75}
          className="transition-transform duration-300 group-hover/add:rotate-90"
        />
        Add task
      </Button>
    </DialogTrigger>
  );
}

/** The same without text, for the bottom bar of phones. */
export function CreateTaskIconButton() {
  return (
    <DialogTrigger asChild>
      <Button
        aria-label="Add task"
        className="size-13 rounded-[14px] hover:bg-primary-hover active:scale-[0.98]"
      >
        <Plus className="size-6" strokeWidth={1.75} />
      </Button>
    </DialogTrigger>
  );
}

interface CreateTaskDialogProps {
  /** The day the list is filtered by, which new tasks then start out with. */
  selectedDay: string | null;
  /** Has a button to open it somewhere. */
  children: ReactNode;
}

/**
 * Goes around all pages, so that the dialog and what was typed in it stay
 * when the button moves to another place, e.g. after turning a phone.
 */
export function CreateTaskDialog({
  selectedDay,
  children,
}: CreateTaskDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const createTask = useCreateTask();

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {children}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a task</DialogTitle>
          <DialogDescription className="max-sm:sr-only">
            Describe the task and choose when it is due.
          </DialogDescription>
        </DialogHeader>
        <TaskForm
          selectedDay={selectedDay}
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
