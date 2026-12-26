import { CircleCheck, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router";
import { SegmentedControl } from "@/components/segmented-control";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { PastTaskRow } from "./components/past-task-row";
import { SettingsHeading } from "./components/settings-heading";
import { showMockToast } from "./mock-data";
import { RETENTIONS, usePastTasks, type Outcome } from "./past-tasks";

const OUTCOMES = [
  { value: "completed", label: "Completed" },
  { value: "deleted", label: "Deleted" },
] as const;

export default function PastTasksPage() {
  const { pastTasks, setPastTasks, retention } = usePastTasks();
  const [outcome, setOutcome] = useState<Outcome>("completed");
  const tasks = pastTasks.filter((task) => task.outcome === outcome);
  const retentionLabel = RETENTIONS.find(
    ({ value }) => value === retention
  )!.label.toLowerCase();

  const remove = (id: string, message: string) => {
    setPastTasks(pastTasks.filter((task) => task.id !== id));
    showMockToast(message);
  };

  return (
    <>
      <SettingsHeading
        title="Completed and deleted tasks"
        backTo="/settings#tasks"
        backLabel="Settings"
      />
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
          <p className="text-[15px]/5.5 text-pretty text-muted-foreground">
            {retention === "never"
              ? "Tasks are kept until you delete them."
              : `Tasks are permanently deleted ${retentionLabel}.`}{" "}
            <Link
              to="/settings#tasks"
              className="font-medium text-primary underline underline-offset-3"
            >
              Change
            </Link>
          </p>
          <SegmentedControl
            label="Show"
            options={OUTCOMES}
            value={outcome}
            onChange={setOutcome}
            className="flex-none bg-muted md:w-66"
          />
        </div>

        {tasks.length > 0 ? (
          <ul key={outcome} className="relative overflow-x-clip border-b">
            <AnimatePresence mode="popLayout">
              {tasks.map((task) => (
                <motion.li
                  key={task.id}
                  layout="position"
                  className="border-t bg-background"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 32, transition: { duration: 0.2 } }}
                >
                  <PastTaskRow
                    task={task}
                    retention={retention}
                    onRestore={() =>
                      remove(task.id, `Restored “${task.description}”`)
                    }
                    onDelete={() =>
                      remove(task.id, `Deleted “${task.description}”`)
                    }
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                {outcome === "completed" ? <CircleCheck /> : <Trash2 />}
              </EmptyMedia>
              <EmptyTitle className="text-base">No {outcome} tasks</EmptyTitle>
              <EmptyDescription>
                {outcome === "completed"
                  ? "Tasks you tick off will show up here."
                  : "Tasks you delete will show up here."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </>
  );
}
