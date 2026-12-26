import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { useMarkTaskDone } from "../api";
import type { Task } from "../types";

/** Long enough to see the task being struck through. */
const HIDE_DELAY_MS = 550;
const UNDO_DELAY_MS = 5000;
/** How long before its due time the server should hear about a task. */
const DUE_MARGIN_MS = 1500;

/**
 * A task that isn't done by its due time resets the streak, so there is less
 * time to undo when that is close.
 */
const getUndoDelay = ({ date }: Task) => {
  const timeLeft = new Date(date).getTime() - Date.now();
  if (timeLeft <= 0) return UNDO_DELAY_MS;
  return Math.min(UNDO_DELAY_MS, Math.max(0, timeLeft - DUE_MARGIN_MS));
};

interface TaskCompletionProps {
  task: Task;
  /** Skips the rest of the undo time. */
  isUrgent: boolean;
  /** Called when the task should leave the list. */
  onHide: (taskId: string) => void;
  /** Called once the task has been undone, or marked as done on the server. */
  onSettled: (taskId: string) => void;
}

/** Offers to undo a ticked task, then marks it as done. Renders only a toast. */
export function TaskCompletion({
  task,
  isUrgent,
  onHide,
  onSettled,
}: TaskCompletionProps) {
  const { _id: taskId, description } = task;
  const [undoDelay] = useState(() => getUndoDelay(task));
  const { mutate } = useMarkTaskDone(taskId);
  const isCommitted = useRef(false);
  const isUndone = useRef(false);
  const isMounted = useRef(false);
  // Fixed, or a toast dismissed and shown again by StrictMode would appear twice.
  const toastId = useId();

  useEffect(() => {
    const commit = () => {
      if (isCommitted.current) return;
      isCommitted.current = true;
      onHide(taskId);
      mutate(undefined, { onSettled: () => onSettled(taskId) });
    };

    if (isUrgent || undoDelay === 0) {
      commit();
      return;
    }

    toast(`Completing “${description}”`, {
      id: toastId,
      // Closed below, together with the timer that decides when it's too late.
      duration: Infinity,
      action: {
        label: "Undo",
        onClick: () => {
          if (isCommitted.current) return;
          isUndone.current = true;
          onSettled(taskId);
        },
      },
    });
    const commitAndClose = () => {
      toast.dismiss(toastId);
      commit();
    };

    // Closing the tab would lose the tick, and these are the last events.
    const commitWhenHidden = () => {
      if (document.visibilityState === "hidden") commitAndClose();
    };
    document.addEventListener("visibilitychange", commitWhenHidden);
    window.addEventListener("pagehide", commitAndClose);
    const hideTimer = setTimeout(() => onHide(taskId), HIDE_DELAY_MS);
    const commitTimer = setTimeout(commitAndClose, undoDelay);

    return () => {
      document.removeEventListener("visibilitychange", commitWhenHidden);
      window.removeEventListener("pagehide", commitAndClose);
      clearTimeout(hideTimer);
      clearTimeout(commitTimer);
      toast.dismiss(toastId);
    };
  }, [
    taskId,
    toastId,
    description,
    undoDelay,
    isUrgent,
    mutate,
    onHide,
    onSettled,
  ]);

  // Going to another page ends the undo time as well, or the tick would be lost.
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      // Later, as StrictMode unmounts and mounts again right away.
      setTimeout(() => {
        if (isMounted.current || isCommitted.current || isUndone.current) return;
        isCommitted.current = true;
        mutate();
      });
    };
  }, [mutate]);

  return null;
}
