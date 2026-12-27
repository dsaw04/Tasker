import { useCallback, useRef, useState } from "react";
import type { Task } from "./types";

export interface Completion {
  id: number;
  /** One that was ticked, or several that were completed together. */
  tasks: Task[];
  /** Ticked tasks stay on screen for a moment before they leave the list. */
  isHidden: boolean;
  /** The server couldn't be told. */
  hasFailed: boolean;
  /** Goes up each time that the server is told again. */
  attempt: number;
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
    setCompletions((current) => [
      ...current,
      { id, tasks, isHidden: false, hasFailed: false, attempt: 1 },
    ]);
  }, []);

  const update = useCallback(
    (id: number, changes: Partial<Completion>) =>
      setCompletions((current) =>
        current.map((completion) =>
          completion.id === id ? { ...completion, ...changes } : completion
        )
      ),
    []
  );

  const hide = useCallback(
    (id: number) => update(id, { isHidden: true }),
    [update]
  );

  const fail = useCallback(
    (id: number) => update(id, { hasFailed: true }),
    [update]
  );

  const remove = useCallback((id: number) => {
    setCompletions((current) =>
      current.filter((completion) => completion.id !== id)
    );
  }, []);

  const retryFailed = useCallback(() => {
    setCompletions((current) =>
      current.map((completion) =>
        completion.hasFailed
          ? { ...completion, hasFailed: false, attempt: completion.attempt + 1 }
          : completion
      )
    );
  }, []);

  const removeFailed = useCallback(() => {
    setCompletions((current) =>
      current.some(({ hasFailed }) => hasFailed)
        ? current.filter(({ hasFailed }) => !hasFailed)
        : current
    );
  }, []);

  return { completions, start, hide, remove, fail, retryFailed, removeFailed };
};
