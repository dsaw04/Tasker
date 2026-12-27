import { useEffect, useId, useRef, useState } from "react";
import { useLocation } from "react-router";
import { toast } from "sonner";
import { useMarkTasksDone } from "../api";
import { countTasks } from "../task-view";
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

const getLabel = (tasks: Task[]) =>
  tasks.length === 1 ? `“${tasks[0].description}”` : countTasks(tasks.length);

interface TaskCompletionProps {
  id: number;
  /** They are undone together. Has to stay the same array. */
  tasks: Task[];
  /** Skips the rest of the undo time. */
  isUrgent: boolean;
  /** Called when the tasks should leave the list. */
  onHide: (id: number) => void;
  /** Called once the tasks were undone, or marked as done on the server. */
  onSettled: (id: number) => void;
  /** Called when the server couldn't be told. */
  onFailed: (id: number) => void;
}

/** Offers to undo ticked tasks, then marks them as done. Renders only a toast. */
export function TaskCompletion({
  id,
  tasks,
  isUrgent,
  onHide,
  onSettled,
  onFailed,
}: TaskCompletionProps) {
  // Going to another page ends the undo time as well.
  const { pathname } = useLocation();
  const [startedOn] = useState(pathname);
  const isDue = isUrgent || pathname !== startedOn;
  // The task that is due first decides for all of them.
  const [undoDelay] = useState(() => Math.min(...tasks.map(getUndoDelay)));
  const { mutate } = useMarkTasksDone(tasks);
  const isCommitted = useRef(false);
  const isUndone = useRef(false);
  const isMounted = useRef(false);
  // Fixed, or a toast dismissed and shown again by StrictMode would appear twice.
  const toastId = useId();

  useEffect(() => {
    // Too late to undo, also when logging out is called off after all.
    if (isCommitted.current) return;

    const commit = () => {
      if (isCommitted.current) return;
      isCommitted.current = true;
      onHide(id);
      mutate(undefined, {
        onSuccess: () => onSettled(id),
        onError: () => onFailed(id),
      });
    };

    if (isDue || undoDelay === 0) {
      commit();
      return;
    }

    toast(`Completing ${getLabel(tasks)}`, {
      id: toastId,
      // Closed below, together with the timer that decides when it's too late.
      duration: Infinity,
      action: {
        label: "Undo",
        onClick: () => {
          if (isCommitted.current) return;
          isUndone.current = true;
          onSettled(id);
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
    const hideTimer = setTimeout(() => onHide(id), HIDE_DELAY_MS);
    const commitTimer = setTimeout(commitAndClose, undoDelay);

    return () => {
      document.removeEventListener("visibilitychange", commitWhenHidden);
      window.removeEventListener("pagehide", commitAndClose);
      clearTimeout(hideTimer);
      clearTimeout(commitTimer);
      toast.dismiss(toastId);
    };
  }, [
    id,
    tasks,
    toastId,
    undoDelay,
    isDue,
    mutate,
    onHide,
    onSettled,
    onFailed,
  ]);

  // The session can end before the undo time does, and the tick would be lost.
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
