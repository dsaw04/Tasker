import { useEffect, useState, type ReactNode } from "react";
import { useLogout } from "@/features/auth/api";
import { CompletionsContext, type LogoutState } from "../completions-context";
import { useTaskCompletions } from "../use-task-completions";
import { TaskCompletion } from "./task-completion";

/**
 * Goes around all signed-in pages, so that logging out can wait for ticked
 * tasks wherever that happens.
 */
export function CompletionsProvider({ children }: { children: ReactNode }) {
  const { completions, start, hide, remove, fail, retryFailed, removeFailed } =
    useTaskCompletions();
  const { mutate: logOut, isPending } = useLogout();
  const [isLeaving, setIsLeaving] = useState(false);
  const hasFailed =
    completions.length > 0 && completions.every(({ hasFailed }) => hasFailed);

  useEffect(() => {
    if (!isLeaving || completions.length > 0) return;
    logOut(undefined, { onError: () => setIsLeaving(false) });
  }, [isLeaving, completions.length, logOut]);

  // Only logging out needs to know. Otherwise the tasks just come back.
  useEffect(() => {
    if (!isLeaving) removeFailed();
  }, [isLeaving, completions, removeFailed]);

  const getStatus = (): LogoutState["status"] => {
    if (isPending) return "leaving";
    if (!isLeaving) return "idle";
    if (hasFailed) return "failed";
    return completions.length > 0 ? "saving" : "leaving";
  };

  const logout: LogoutState = {
    status: getStatus(),
    unsavedCount: completions.flatMap(({ tasks }) => tasks).length,
    start: () => setIsLeaving(true),
    retry: retryFailed,
    leaveAnyway: () => logOut(),
    cancel: () => setIsLeaving(false),
  };

  return (
    <CompletionsContext value={{ completions, complete: start, logout }}>
      {children}
      {completions.map(({ id, attempt, tasks }) => (
        <TaskCompletion
          // Starts over when it is tried again.
          key={`${id}-${attempt}`}
          id={id}
          tasks={tasks}
          isUrgent={isLeaving}
          onHide={hide}
          onSettled={remove}
          onFailed={fail}
        />
      ))}
    </CompletionsContext>
  );
}
