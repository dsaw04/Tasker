import { useEffect, useRef, useState } from "react";
import type { Task } from "./types";

const NONE: ReadonlySet<string> = new Set();

/**
 * Chooses several tasks, to do something with all of them at once.
 * @param candidates What can be selected. Tasks that are no longer in there,
 * e.g. because of a search, don't count as selected.
 */
export const useTaskSelection = (candidates: Task[]) => {
  /** Null while not selecting. */
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string> | null>(
    null
  );
  const isActive = selectedIds !== null;
  const isSelected = ({ _id }: Task) => selectedIds?.has(_id) ?? false;

  // What was focused is gone at the end, so go back to where it began.
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasActive = useRef(false);
  useEffect(() => {
    if (wasActive.current && !isActive) {
      triggerRef.current?.focus({ preventScroll: true });
    }
    wasActive.current = isActive;
  }, [isActive]);

  return {
    isActive,
    triggerRef,
    tasks: candidates.filter(isSelected),
    maxCount: candidates.length,
    isSelected,
    onToggle: ({ _id }: Task) =>
      setSelectedIds((current) => {
        const next = new Set(current);
        if (!next.delete(_id)) next.add(_id);
        return next;
      }),
    selectAll: () => setSelectedIds(new Set(candidates.map(({ _id }) => _id))),
    clear: () => setSelectedIds(NONE),
    start: () => setSelectedIds(NONE),
    stop: () => setSelectedIds(null),
  };
};
