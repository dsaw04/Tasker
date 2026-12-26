import { AnimatePresence, motion } from "motion/react";
import { toDayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Task } from "../types";
import { TaskRow } from "./task-row";

const STAGGER_SECONDS = 0.04;
/** Rows after this one appear together, so a full page doesn't feel slow. */
const MAX_STAGGERED_ROWS = 6;

interface TaskListProps {
  tasks: Task[];
  now: number;
  isDone: (task: Task) => boolean;
  onDone: (task: Task) => void;
  /** While choosing several tasks. */
  selection?: {
    isSelected: (task: Task) => boolean;
    onToggle: (task: Task) => void;
  };
}

/** Tasks slide in and out, and the ones below move up to fill the gap. */
export function TaskList({
  tasks,
  now,
  isDone,
  onDone,
  selection,
}: TaskListProps) {
  return (
    <ul className="relative not-empty:border-b">
      <AnimatePresence mode="popLayout">
        {tasks.map((task, index) => {
          const isNewDay =
            index === 0 ||
            toDayKey(tasks[index - 1].date) !== toDayKey(task.date);

          return (
            <motion.li
              key={task._id}
              layout="position"
              className={cn(
                "relative bg-background before:absolute before:top-0 before:right-0 before:h-px before:bg-border",
                // Tasks of the same day only have a line between themselves.
                isNewDay ? "before:left-0" : "before:left-8.75 md:before:left-31"
              )}
              initial={{ opacity: 0, y: 12 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: {
                  delay: Math.min(index, MAX_STAGGERED_ROWS) * STAGGER_SECONDS,
                },
              }}
              exit={{ opacity: 0, x: 32, transition: { duration: 0.2 } }}
            >
              <TaskRow
                task={task}
                now={now}
                hasDay={isNewDay}
                isDone={isDone(task)}
                onDone={onDone}
                selection={
                  selection && {
                    isSelected: selection.isSelected(task),
                    onToggle: () => selection.onToggle(task),
                  }
                }
              />
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
