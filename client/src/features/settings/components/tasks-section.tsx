import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { SegmentedControl } from "@/components/segmented-control";
import { Button } from "@/components/ui/button";
import { PAGE_SIZES } from "@/features/tasks/task-view";
import {
  useCalendarView,
  useDefaultSort,
  usePageSize,
} from "@/features/tasks/use-preferences";
import { showMockToast } from "../mock-data";
import {
  getDaysLeft,
  RETENTIONS,
  usePastTasks,
  type Retention,
} from "../past-tasks";
import { SHOWS_PREVIEWS } from "../previews";
import { SettingsDialog } from "./settings-dialog";
import { SettingRow, SettingsSection } from "./settings-section";
import { SettingsSelect } from "./settings-select";

const SORT_OPTIONS = [
  { value: "chronological", label: "Chronological" },
  { value: "priority", label: "Priority" },
  { value: "alphabetical", label: "Alphabetical" },
] as const;

const PAGE_SIZE_OPTIONS = PAGE_SIZES.map((size) => ({
  value: String(size),
  label: String(size),
}));

const CALENDAR_VIEW_OPTIONS = [
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
] as const;

const SEGMENTED_CLASS = "flex-none bg-muted md:w-58";
const RETENTION_LABEL = "Permanently delete completed and deleted tasks";

function RetentionSetting() {
  const { pastTasks, setPastTasks, retention, setRetention } = usePastTasks();
  const [isAsking, setIsAsking] = useState(false);
  /** The choice that would delete tasks, and how many. */
  const [pending, setPending] = useState({ retention, count: 0 });
  const countLabel = pending.count === 1 ? "1 task" : `${pending.count} tasks`;

  const change = (next: Retention) => {
    const count = pastTasks.filter(
      (task) => getDaysLeft(task, next) <= 0
    ).length;
    if (count === 0) {
      setRetention(next);
      return;
    }
    setPending({ retention: next, count });
    setIsAsking(true);
  };

  return (
    <SettingRow isStacked label={RETENTION_LABEL}>
      <SettingsSelect
        label={RETENTION_LABEL}
        options={RETENTIONS}
        value={retention}
        onChange={change}
      />
      <SettingsDialog
        isOpen={isAsking}
        onOpenChange={setIsAsking}
        title="Delete older tasks now?"
        description={`${countLabel} will be permanently deleted. You can't undo this.`}
        confirmLabel={`Delete ${countLabel}`}
        isDestructive
        onConfirm={() => {
          setRetention(pending.retention);
          setPastTasks(
            pastTasks.filter((task) => getDaysLeft(task, pending.retention) > 0)
          );
          showMockToast(`Deleted ${countLabel}`);
        }}
      />
    </SettingRow>
  );
}

export function TasksSection() {
  const [pageSize, setPageSize] = usePageSize();
  const [defaultSort, setDefaultSort] = useDefaultSort();
  const [calendarView, setCalendarView] = useCalendarView();

  return (
    <SettingsSection id="tasks">
      {SHOWS_PREVIEWS && <RetentionSetting />}
      <SettingRow isStacked label="Tasks per page">
        <SegmentedControl
          label="Tasks per page"
          options={PAGE_SIZE_OPTIONS}
          value={String(pageSize)}
          onChange={(value) => {
            const size = PAGE_SIZES.find((size) => String(size) === value);
            if (size) setPageSize(size);
          }}
          className={SEGMENTED_CLASS}
        />
      </SettingRow>
      <SettingRow isStacked label="Default sort">
        <SettingsSelect
          label="Default sort"
          options={SORT_OPTIONS}
          value={defaultSort}
          onChange={setDefaultSort}
        />
      </SettingRow>
      <SettingRow
        isStacked
        label="Calendar opens on"
        description="Desktop only"
      >
        <SegmentedControl
          label="Calendar opens on"
          options={CALENDAR_VIEW_OPTIONS}
          value={calendarView}
          onChange={setCalendarView}
          className={SEGMENTED_CLASS}
        />
      </SettingRow>
      {SHOWS_PREVIEWS && (
        <div className="border-t">
          <Button
            asChild
            variant="ghost"
            size="xl"
            className="-mx-3 flex h-15 justify-between gap-4 border-0 px-3"
          >
            <Link to="/settings/past-tasks">
              Completed and deleted tasks
              <ChevronRight
                className="text-muted-foreground"
                strokeWidth={1.75}
              />
            </Link>
          </Button>
        </div>
      )}
    </SettingsSection>
  );
}
