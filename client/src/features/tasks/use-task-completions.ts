import { useCallback, useState } from "react";
import type { Task } from "./types";

interface Completion {
  task: Task;
  /** The ticked task stays on screen for a moment before it leaves the list. */
  isHidden: boolean;
}

/**
 * Tasks that have been ticked but can still be undone. The server
 * counts a task for the streak when it is marked as done, so it is only told
 * once the undo time is up: see `TaskCompletion`, which has to be rendered for each of these.
 */
export const useTaskCompletions = () => {
  const [completions, setCompletions] = useState<Completion[]>([]);

  const start = useCallback((task: Task) => {
    setCompletions((current) => [...current, { task, isHidden: false }]);
  }, []);

  const hide = useCallback((taskId: string) => {
    setCompletions((current) =>
      current.map((completion) =>
        completion.task._id === taskId
          ? { ...completion, isHidden: true }
          : completion
      )
    );
  }, []);

  const remove = useCallback((taskId: string) => {
    setCompletions((current) =>
      current.filter(({ task }) => task._id !== taskId)
    );
  }, []);

  return { completions, start, hide, remove };
};
