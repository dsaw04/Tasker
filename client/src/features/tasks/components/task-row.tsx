import { format } from "date-fns";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { IconButton } from "@/components/icon-button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { useDeleteTask } from "../api";
import { getDueDay } from "../calendar-days";
import { TASK_STATUS_LABELS, type Task, type TaskStatus } from "../types";
import { ConfirmDialog } from "./confirm-dialog";
import { UpdateTaskDialog } from "./update-task-dialog";

const STATUS_BADGE_CLASSES: Record<TaskStatus, string> = {
  "to-do": "bg-to-do text-to-do-foreground",
  "check-in": "bg-check-in text-check-in-foreground",
};

interface TaskRowProps {
  task: Task;
  now: number;
  /** Off when the row is already below a heading with its day. */
  hasDay: boolean;
  /** The task has been ticked and is about to leave the list. */
  isDone: boolean;
  onDone: (task: Task) => void;
}

export function TaskRow({ task, now, hasDay, isDone, onDone }: TaskRowProps) {
  const deleteTask = useDeleteTask(task._id);
  const date = new Date(task.date);
  const dueDay = getDueDay(date, now);
  const Description = hasDay ? "h2" : "h3";

  return (
    <div
      className={cn(
        "flex flex-col gap-0.5 md:flex-row md:items-center md:gap-3 md:py-3.5",
        hasDay ? "pt-3.5 pb-3 md:min-h-[87px]" : "pt-1.5 pb-3 md:min-h-18"
      )}
    >
      {hasDay && (
        <div className="flex items-baseline gap-2 text-sm/5 md:w-28 md:flex-none md:flex-col md:gap-0">
          <span className="font-semibold md:text-base/[23px]">
            {dueDay.title}
          </span>
          <span className="text-muted-foreground">{dueDay.detail}</span>
        </div>
      )}

      <div className="flex min-w-0 flex-1 items-start md:items-center md:gap-3">
        <motion.label
          whileTap={{ scale: 0.85 }}
          className={cn(
            "-ml-2.75 flex size-11 flex-none cursor-pointer items-center justify-center",
            hasDay && "md:ml-0"
          )}
        >
          <Checkbox
            checked={isDone}
            disabled={isDone}
            onCheckedChange={() => onDone(task)}
            aria-label={`Mark ${task.description} as done`}
            className="size-5.5 rounded-full border-[1.75px] bg-background hover:border-primary disabled:opacity-100"
          >
            <span className="size-1.75 animate-in rounded-full bg-primary-foreground duration-200 zoom-in-0" />
          </Checkbox>
        </motion.label>

        <div className="relative flex min-w-0 flex-1 flex-col gap-2 pt-2.5 pl-0.5 md:flex-row md:flex-wrap md:items-center md:gap-x-3 md:gap-y-1.5 md:py-0 md:pr-22 md:pl-0">
          <Description className="min-w-0 text-base/[23px] font-medium text-pretty wrap-anywhere md:text-[17px]/6">
            {/* The strike-through is a background, so it can be drawn in. */}
            <span
              className={cn(
                "bg-linear-to-r from-current to-current bg-size-[0%_1.5px] bg-position-[0_55%] bg-no-repeat transition-[background-size,color] duration-300 ease-out",
                isDone && "bg-size-[100%_1.5px] text-muted-foreground"
              )}
            >
              {task.description}
            </span>
          </Description>
          <div className="flex items-center gap-2.5">
            <Badge
              className={cn(
                "h-6 rounded-md border-0 px-2 text-[13px]/4.5",
                task.isOverdue
                  ? "bg-overdue text-overdue-foreground"
                  : STATUS_BADGE_CLASSES[task.status]
              )}
            >
              {task.isOverdue ? "Overdue" : TASK_STATUS_LABELS[task.status]}
            </Badge>
            <time
              dateTime={task.date}
              className="text-sm/5 text-muted-foreground tabular-nums md:absolute md:top-1/2 md:right-0 md:w-19 md:-translate-y-1/2 md:text-right md:text-base"
            >
              {format(date, "h:mm aaa")}
            </time>
            {task.googleEvent && (
              <img
                src="/assets/google-color.svg"
                alt="From Google Calendar"
                title="From Google Calendar"
                className="size-4 flex-none"
              />
            )}
          </div>
        </div>

        <div className="-mr-3 flex flex-none text-muted-foreground md:mr-0">
          {task.googleEvent ? (
            <IconButton
              asChild
              variant="ghost"
              size="icon-xl"
              label={`Edit ${task.description} in Google Calendar`}
              tooltip="Edit in Google Calendar"
            >
              <a href={task.googleEvent.link} target="_blank" rel="noreferrer">
                <ExternalLink className="size-4.5" strokeWidth={1.75} />
              </a>
            </IconButton>
          ) : (
            <UpdateTaskDialog
              task={task}
              trigger={
                <IconButton
                  variant="ghost"
                  size="icon-xl"
                  label={`Edit ${task.description}`}
                  tooltip="Edit"
                  disabled={isDone}
                >
                  <Pencil className="size-4.5" strokeWidth={1.75} />
                </IconButton>
              }
            />
          )}
          <ConfirmDialog
            mutation={deleteTask}
            title="Delete task"
            description={
              <>
                <strong className="font-medium wrap-anywhere text-foreground">
                  {task.description}
                </strong>{" "}
                will move to your deleted tasks. You can restore it from the
                settings.
                {task.googleEvent && " Its event stays in Google Calendar."}
              </>
            }
            confirmLabel="Delete"
            pendingLabel="Deleting..."
            confirmClassName="bg-destructive hover:bg-destructive/85"
            trigger={
              <IconButton
                variant="ghost"
                size="icon-xl"
                label={`Delete ${task.description}`}
                tooltip="Delete"
                disabled={isDone}
              >
                <Trash2 className="size-4.5" strokeWidth={1.75} />
              </IconButton>
            }
          />
        </div>
      </div>
    </div>
  );
}
