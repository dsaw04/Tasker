import { CircleCheck, Trash2 } from "lucide-react";
import { IconButton } from "@/components/icon-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useDeleteTask, useMarkTaskDone } from "../api";
import { TASK_STATUS_LABELS, type Task } from "../types";
import { ConfirmDialog } from "./confirm-dialog";
import { UpdateTaskDialog } from "./update-task-dialog";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "numeric",
  hour12: true,
});

const getAppearance = ({ isOverdue, status }: Task) => {
  if (isOverdue) {
    return { label: "Overdue", dot: "bg-red-400", text: "text-red-500" };
  }
  const label = TASK_STATUS_LABELS[status];
  return status === "to-do"
    ? { label, dot: "bg-yellow-400", text: "text-yellow-500" }
    : { label, dot: "bg-green-400", text: "text-green-500" };
};

export function TaskCard({ task }: { task: Task }) {
  const markDone = useMarkTaskDone(task._id);
  const deleteTask = useDeleteTask(task._id);
  const appearance = getAppearance(task);
  const taskName = (
    <strong className="font-medium text-foreground">{task.description}</strong>
  );

  return (
    <li>
      <Card size="sm">
        <CardHeader>
          <CardTitle role="heading" aria-level={3} className="wrap-anywhere">
            {task.description}
          </CardTitle>
          <CardDescription>
            <time dateTime={task.date}>
              {dateFormatter.format(new Date(task.date))}
            </time>
          </CardDescription>
          <CardAction className="flex gap-1">
            <ConfirmDialog
              mutation={markDone}
              title="Mark Task as Done"
              description={
                <>
                  Are you sure you want to mark the task {taskName} as done?
                  This action cannot be undone.
                </>
              }
              confirmLabel="Mark Done"
              pendingLabel="Marking..."
              trigger={
                <IconButton
                  label="Mark as done"
                  tooltip="Mark this task as done. This increments your streak!"
                  className="text-green-500 hover:text-green-600"
                >
                  <CircleCheck />
                </IconButton>
              }
            />
            <UpdateTaskDialog task={task} />
            <ConfirmDialog
              mutation={deleteTask}
              title="Delete Task"
              description={
                <>
                  This action will permanently delete the task {taskName}. Are
                  you sure?
                </>
              }
              confirmLabel="Delete"
              pendingLabel="Deleting..."
              confirmClassName="bg-destructive hover:bg-destructive/80"
              trigger={
                <IconButton
                  label="Delete this task"
                  className="text-red-500 hover:text-red-600"
                >
                  <Trash2 />
                </IconButton>
              }
            />
          </CardAction>
        </CardHeader>
        <CardContent>
          <Badge variant="outline" className={appearance.text}>
            <span className={cn("size-2 rounded-full", appearance.dot)} />
            {appearance.label}
          </Badge>
        </CardContent>
      </Card>
    </li>
  );
}
