import { useCallback, useRef, useState } from "react";
import type { Task } from "./types";

interface Completion {
  id: number;
  /** One that was ticked, or several that were completed together. */
  tasks: Task[];
  /** Ticked tasks stay on screen for a moment before they leave the list. */
  isHidden: boolean;
}

/**
 * Tasks that have been ticked but can still be undone. The server
 * counts a task for the streak when it is marked as done, so it is only told
 * once the undo time is up: see `TaskCompletion`, which has to be rendered for each of these.
 */
export const useTaskCompletions = () => {
  const [completions, setCompletions] = useState<Completion[]>([]);

  const lastId = useRef(0);

  const start = useCallback((tasks: Task[]) => {
    lastId.current += 1;
    const id = lastId.current;
    setCompletions((current) => [...current, { id, tasks, isHidden: false }]);
  }, []);

  const hide = useCallback((id: number) => {
    setCompletions((current) =>
      current.map((completion) =>
        completion.id === id
          ? { ...completion, isHidden: true }
          : completion
      )
    );
  }, []);

  const remove = useCallback((id: number) => {
    setCompletions((current) =>
      current.filter((completion) => completion.id !== id)
    );
  }, []);

  return { completions, start, hide, remove };
};
