import { createContext, useContext } from "react";
import type { Task } from "./types";
import type { Completion } from "./use-task-completions";

export interface LogoutState {
  /**
   * Ticked tasks still have to reach the server before the session ends:
   * "saving" waits for them and "leaving" for the logout itself.
   */
  status: "idle" | "saving" | "failed" | "leaving";
  /** How many ticked tasks the server doesn't know about yet. */
  unsavedCount: number;
  start: () => void;
  /** After it failed: sends the ticked tasks again. */
  retry: () => void;
  /** After it failed: logs out without them. */
  leaveAnyway: () => void;
  /** After it failed: stays, and puts the tasks back in the list. */
  cancel: () => void;
}

interface CompletionsContextValue {
  completions: Completion[];
  /** Marks tasks as done, unless that is undone in time. */
  complete: (tasks: Task[]) => void;
  logout: LogoutState;
}

export const CompletionsContext = createContext<CompletionsContextValue | null>(
  null
);

export const useCompletions = () => {
  const context = useContext(CompletionsContext);
  if (!context) {
    throw new Error("useCompletions needs a CompletionsProvider above it");
  }
  return context;
};
