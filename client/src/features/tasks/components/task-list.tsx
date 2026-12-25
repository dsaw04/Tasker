import { AnimatePresence, motion } from "motion/react";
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
}

/** Tasks slide in and out, and the ones below move up to fill the gap. */
export function TaskList({ tasks, now, isDone, onDone }: TaskListProps) {
  return (
    <ul className="relative not-empty:border-b">
      <AnimatePresence mode="popLayout">
        {tasks.map((task, index) => (
          <motion.li
            key={task._id}
            layout="position"
            className="border-t bg-background"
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
              isDone={isDone(task)}
              onDone={onDone}
            />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
