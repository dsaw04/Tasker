import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { useId, useRef, useState } from "react";
import { IconButton } from "@/components/icon-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { useDeleteTask, useReplyToInvite } from "../api";
import { getDueDay } from "../calendar-days";
import { isSelectable } from "../task-view";
import {
  TASK_STATUS_LABELS,
  type InviteReply,
  type Task,
  type TaskStatus,
} from "../types";
import { ConfirmDialog } from "./confirm-dialog";
import { TaskNotes } from "./task-notes";
import { TaskTime } from "./task-time";
import { TaskTitle } from "./task-title";
import { UpdateTaskDialog } from "./update-task-dialog";

const STATUS_BADGE_CLASSES: Record<TaskStatus, string> = {
  "to-do": "bg-to-do text-to-do-foreground",
  "check-in": "bg-check-in text-check-in-foreground",
};

/** Google events only have a type if something is up with them. */
const getBadge = ({ isOverdue, status, googleEvent }: Task) => {
  if (isOverdue) {
    return { label: "Overdue", className: "bg-overdue text-overdue-foreground" };
  }
  if (!googleEvent) {
    return {
      label: TASK_STATUS_LABELS[status],
      className: STATUS_BADGE_CLASSES[status],
    };
  }
  if (googleEvent.reply === "tentative") {
    return { label: "Maybe", className: "bg-muted text-foreground" };
  }
  if (googleEvent.reply === "declined") {
    return { label: "Declined", className: "bg-muted text-muted-foreground" };
  }
  return null;
};

const REPLY_OPTIONS = [
  { reply: "accepted", label: "Accept" },
  { reply: "tentative", label: "Maybe" },
  { reply: "declined", label: "Decline" },
] as const;

/** Changes an invite that has been answered. */
const REPLY_ACTIONS = {
  accepted: { label: "Decline", name: "Decline" },
  tentative: { label: "Reply", name: "Change reply to" },
  declined: { label: "Undo", name: "Undo decline of" },
} as const;

interface TaskRowProps {
  task: Task;
  now: number;
  /** Off when the row above it is on the same day. */
  hasDay: boolean;
  /** The task has been ticked and is about to leave the list. */
  isDone: boolean;
  onDone: (task: Task) => void;
  /** While choosing several tasks. Takes the place of everything else to do. */
  selection?: { isSelected: boolean; onToggle: () => void };
}

export function TaskRow({
  task,
  now,
  hasDay,
  isDone,
  onDone,
  selection,
}: TaskRowProps) {
  const { description, notes, googleEvent } = task;
  const deleteTask = useDeleteTask(task._id);
  const replyToInvite = useReplyToInvite(task._id);
  const dueDay = getDueDay(new Date(task.date), now);
  const badge = getBadge(task);

  const row = useRef<HTMLDivElement>(null);
  const notesId = useId();
  const [areNotesOpen, setAreNotesOpen] = useState(false);

  // There is nothing left to answer once an event is over.
  const reply = task.isOverdue ? null : googleEvent?.reply;
  const [isChangingReply, setIsChangingReply] = useState(false);
  const isAsking =
    !selection &&
    (reply === "needsAction" || (reply === "tentative" && isChangingReply));
  const isTickable = !selection && !isAsking && reply !== "declined";
  const action = reply && reply !== "needsAction" && REPLY_ACTIONS[reply];

  const sendReply = (newReply: InviteReply) => {
    setIsChangingReply(false);
    if (newReply !== reply) replyToInvite.mutate(newReply);
  };

  return (
    <div
      ref={row}
      onKeyDown={(event) => {
        // Dialogs that were opened from here are only inside it for React.
        if (
          event.key !== "Escape" ||
          !areNotesOpen ||
          !row.current?.contains(event.target as Node)
        ) {
          return;
        }
        setAreNotesOpen(false);
        row.current
          .querySelector<HTMLElement>("[aria-expanded][aria-controls]")
          ?.focus();
      }}
    >
      <div
        className={cn(
          "flex flex-col gap-0.5 pb-3 md:min-h-[86px] md:flex-row md:items-center md:gap-3 md:py-3",
          hasDay ? "pt-3.5" : "pt-2"
        )}
      >
        <div
          className={cn(
            "flex items-baseline gap-2 text-sm/5 md:w-28 md:flex-none md:flex-col md:gap-0",
            !hasDay && "max-md:hidden"
          )}
        >
          {hasDay && (
            <>
              <span className="font-semibold md:text-base/[23px]">
                {dueDay.title}
              </span>
              <span className="text-muted-foreground">{dueDay.detail}</span>
            </>
          )}
        </div>

        <div className="flex min-w-0 flex-1 items-start md:items-center md:gap-3">
          {selection && isSelectable(task) ? (
            <motion.label
              whileTap={{ scale: 0.85 }}
              className="-ml-2.75 flex size-11 flex-none cursor-pointer items-center justify-center md:ml-0"
            >
              <Checkbox
                checked={selection.isSelected}
                disabled={isDone}
                onCheckedChange={selection.onToggle}
                aria-label={`Select ${description}`}
                className="size-5.5 rounded-md border-[1.75px] bg-background hover:border-primary"
              />
            </motion.label>
          ) : isTickable ? (
            <motion.label
              whileTap={{ scale: 0.85 }}
              className="-ml-2.75 flex size-11 flex-none cursor-pointer items-center justify-center md:ml-0"
            >
              <Checkbox
                checked={isDone}
                disabled={isDone}
                onCheckedChange={() => onDone(task)}
                aria-label={`Mark ${description} as done`}
                className="size-5.5 rounded-full border-[1.75px] bg-background hover:border-primary disabled:opacity-100"
              >
                <span className="size-1.75 animate-in rounded-full bg-primary-foreground duration-200 zoom-in-0" />
              </Checkbox>
            </motion.label>
          ) : (
            <div
              aria-hidden
              className="-ml-2.75 flex size-11 flex-none items-center justify-center md:ml-0"
            >
              <span className="flex size-7.5 items-center justify-center rounded-full bg-muted text-sm font-semibold uppercase">
                {[...(googleEvent?.organizer ?? "?")][0]}
              </span>
            </div>
          )}

          <div className="relative flex min-w-0 flex-1 flex-col gap-1.5 pt-2.5 pl-0.5 md:min-h-11 md:flex-row md:flex-wrap md:items-center md:gap-x-3 md:py-0 md:pr-27 md:pl-0">
            <div className={cn(
                "min-w-0",
                // Keeps the buttons on the right, but a badge at the title.
                isAsking && !badge && "md:flex-[1_1_170px]"
              )}>
              <TaskTitle
                title={description}
                isStruck={isDone || reply === "declined"}
                notes={
                  notes
                    ? {
                        id: notesId,
                        isOpen: areNotesOpen,
                        onToggle: () => setAreNotesOpen(!areNotesOpen),
                      }
                    : undefined
                }
              />
              {googleEvent?.organizer && (
                <p className="text-sm/5 wrap-anywhere text-muted-foreground">
                  From {googleEvent.organizer}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2.5 md:contents">
              {badge && (
                <Badge
                  className={cn(
                    "h-6 rounded-md border-0 px-2 text-[13px]/4.5",
                    badge.className
                  )}
                >
                  {badge.label}
                </Badge>
              )}
              <TaskTime task={task} />
            </div>
            {isAsking && (
              <div
                role="group"
                aria-label={`Reply to ${description}`}
                className="flex gap-2 max-md:pt-1.5"
              >
                {REPLY_OPTIONS.map(({ reply: option, label }) => (
                  <Button
                    key={option}
                    variant={option === "accepted" ? "default" : "outline"}
                    size="xl"
                    className={cn(
                      "px-3.5 text-[15px] max-md:flex-1 md:h-10",
                      option === "accepted"
                        ? "hover:bg-primary-hover"
                        : "border-border-strong hover:bg-surface"
                    )}
                    onClick={() => sendReply(option)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            )}
          </div>

          <div
            className={cn(
              "-mr-3 flex flex-none justify-end text-muted-foreground md:mr-0 md:w-22",
              isAsking && "max-md:hidden"
            )}
          >
            {!selection && action && !isAsking && (
              <Button
                variant="ghost"
                size="xl"
                className="px-3 text-[15px]"
                aria-label={`${action.name} ${description}`}
                disabled={isDone}
                onClick={() => {
                  if (reply === "accepted") sendReply("declined");
                  else if (reply === "declined") sendReply("needsAction");
                  else setIsChangingReply(true);
                }}
              >
                {action.label}
              </Button>
            )}
            {!selection && !reply && (
              <>
                {googleEvent ? (
                  <IconButton
                    asChild
                    variant="ghost"
                    size="icon-xl"
                    label={`Edit ${description} in Google Calendar`}
                    tooltip="Edit in Google Calendar"
                  >
                    <a href={googleEvent.link} target="_blank" rel="noreferrer">
                      <ExternalLink className="size-5" strokeWidth={1.75} />
                    </a>
                  </IconButton>
                ) : (
                  <UpdateTaskDialog
                    task={task}
                    trigger={
                      <IconButton
                        variant="ghost"
                        size="icon-xl"
                        label={`Edit ${description}`}
                        tooltip="Edit"
                        disabled={isDone}
                      >
                        <Pencil className="size-5" strokeWidth={1.75} />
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
                        {description}
                      </strong>{" "}
                      will move to your deleted tasks. You can restore it from
                      the settings.
                      {googleEvent && " Its event stays in Google Calendar."}
                    </>
                  }
                  confirmLabel="Delete"
                  pendingLabel="Deleting..."
                  confirmClassName="bg-destructive hover:bg-destructive/85"
                  trigger={
                    <IconButton
                      variant="ghost"
                      size="icon-xl"
                      label={`Delete ${description}`}
                      tooltip="Delete"
                      disabled={isDone}
                    >
                      <Trash2 className="size-5" strokeWidth={1.75} />
                    </IconButton>
                  }
                />
              </>
            )}
          </div>
        </div>
      </div>
      {notes && (
        <TaskNotes id={notesId} task={task} notes={notes} isOpen={areNotesOpen} />
      )}
    </div>
  );
}
