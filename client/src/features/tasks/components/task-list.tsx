import { AnimatePresence, motion } from "motion/react";
import { toDayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { getDueDay } from "../calendar-days";
import type { Task } from "../types";
import { LabelledDivider } from "./labelled-divider";
import { TaskRow } from "./task-row";

const STAGGER_SECONDS = 0.04;
/** Rows after this one appear together, so a full page doesn't feel slow. */
const MAX_STAGGERED_ROWS = 6;

const getEntrance = (index: number) => ({
  opacity: 1,
  y: 0,
  transition: {
    delay: Math.min(index, MAX_STAGGERED_ROWS) * STAGGER_SECONDS,
  },
});

interface TaskListProps {
  tasks: Task[];
  now: number;
  /** Puts a heading above each day. The tasks have to be in date order. */
  isGroupedByDay: boolean;
  isDone: (task: Task) => boolean;
  onDone: (task: Task) => void;
}

/** Tasks slide in and out, and the ones below move up to fill the gap. */
export function TaskList({
  tasks,
  now,
  isGroupedByDay,
  isDone,
  onDone,
}: TaskListProps) {
  return (
    <ul className="relative not-empty:border-b">
      <AnimatePresence mode="popLayout">
        {tasks.flatMap((task, index) => {
          const day = toDayKey(task.date);
          const isNewDay =
            isGroupedByDay &&
            (index === 0 || toDayKey(tasks[index - 1].date) !== day);
          const { title, detail } = getDueDay(new Date(task.date), now);

          return [
            // Next to the tasks, not around them, so that it stays in place
            // while the first task of the day leaves.
            isNewDay && (
              <motion.li
                key={day}
                layout="position"
                className={cn("bg-background", index > 0 && "pt-6 md:pt-8")}
                initial={{ opacity: 0, y: 12 }}
                animate={getEntrance(index)}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
              >
                <LabelledDivider className="py-1.5 text-[15px]/7 md:text-base/7">
                  <h2>
                    <span className="mr-1 text-xl/7 font-semibold tracking-[-0.02em] text-foreground md:text-[22px]/7">
                      {title}
                    </span>{" "}
                    {detail}
                  </h2>
                </LabelledDivider>
              </motion.li>
            ),
            <motion.li
              key={task._id}
              layout="position"
              className={cn("bg-background", !isNewDay && "border-t")}
              initial={{ opacity: 0, y: 12 }}
              animate={getEntrance(index)}
              exit={{ opacity: 0, x: 32, transition: { duration: 0.2 } }}
            >
              <TaskRow
                task={task}
                now={now}
                hasDay={!isGroupedByDay}
                isDone={isDone(task)}
                onDone={onDone}
              />
            </motion.li>,
          ];
        })}
      </AnimatePresence>
    </ul>
  );
}
