import { ListChecks, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode, Ref } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { TaskFilters } from "../task-view";
import { FilterBarButton } from "./filter-bar-button";
import { FilterMenu } from "./filter-menu";
import { SearchInput } from "./search-input";
import { SortMenu } from "./sort-menu";

const CONTENT_CLASS =
  "col-start-1 row-start-1 flex min-w-0 items-center gap-0.5 px-0.5 md:gap-1";

const divider = (
  <Separator
    orientation="vertical"
    className="h-6 bg-border-strong data-vertical:self-center"
  />
);

interface FilterBarProps {
  /** Phones have the search and the actions for selected tasks elsewhere. */
  isPhone: boolean;
  filters: TaskFilters;
  onSearch: (search: string) => void;
  onFilter: (changes: Pick<Partial<TaskFilters>, "sort" | "kinds">) => void;
  selection: {
    isActive: boolean;
    triggerRef: Ref<HTMLButtonElement>;
    /** How many tasks are selected, also on other pages. */
    count: number;
    /** How many tasks could be selected. */
    maxCount: number;
    selectAll: () => void;
    clear: () => void;
    start: () => void;
    stop: () => void;
  };
  /** What to do with the selected tasks. */
  actions: ReactNode;
}

/** Changes what the list shows or, while selecting, what is selected. */
export function FilterBar({
  isPhone,
  filters,
  onSearch,
  onFilter,
  selection,
  actions,
}: FilterBarProps) {
  const { isActive, count, maxCount } = selection;
  const isAll = count > 0 && count === maxCount;
  const transition = { duration: useReducedMotion() ? 0 : 0.14 };

  return (
    <div
      className={cn(
        "grid h-12 flex-none grid-cols-1 grid-rows-1 rounded-xl border transition-[background-color,border-color,box-shadow] duration-140 motion-reduce:transition-none",
        isActive
          ? "border-primary bg-track"
          : "border-input bg-background has-[[type=search]:focus-visible]:border-ring has-[[type=search]:focus-visible]:ring-3 has-[[type=search]:focus-visible]:ring-ring/50"
      )}
    >
      <AnimatePresence initial={false}>
        {!isActive && (
          <motion.div
            key="filters"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: "none" }}
            transition={transition}
            className={CONTENT_CLASS}
          >
            {!isPhone && (
              <>
                <SearchInput
                  value={filters.search}
                  onChange={onSearch}
                  className="h-full max-w-none flex-1 border-0 bg-transparent ring-0!"
                />
                {divider}
              </>
            )}
            <SortMenu
              value={filters.sort}
              onChange={(sort) => onFilter({ sort })}
              isPhone={isPhone}
            />
            {divider}
            <FilterMenu
              value={filters.kinds}
              onChange={(kinds) => onFilter({ kinds })}
              isPhone={isPhone}
            />
            {divider}
            <FilterBarButton
              ref={selection.triggerRef}
              icon={ListChecks}
              aria-label="Select tasks"
              disabled={maxCount === 0}
              onClick={selection.start}
            >
              Select
            </FilterBarButton>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Goes away at once, or its dialogs would take the focus back. */}
      {isActive && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={transition}
          className={CONTENT_CLASS}
        >
          <Button
            variant="ghost"
            size="icon-xl"
            aria-label="Stop selecting"
            className="hover:bg-foreground/6 md:size-10"
            // The button that was pressed to get here is gone.
            autoFocus
            onClick={selection.stop}
          >
            <X strokeWidth={1.75} />
          </Button>
          <p
            role="status"
            className="text-base font-semibold whitespace-nowrap tabular-nums"
          >
            {count > 0 ? `${count} selected` : "Select tasks"}
          </p>
          <Button
            variant="ghost"
            size="xl"
            className="rounded-[9px] px-3 text-[15px] text-primary hover:bg-foreground/6 hover:text-primary-hover max-md:ml-auto md:h-10"
            disabled={maxCount === 0}
            onClick={isAll ? selection.clear : selection.selectAll}
          >
            {isAll ? "Clear all" : "Select all"}
          </Button>
          {!isPhone && (
            <>
              <span className="flex-1" />
              {divider}
              {actions}
            </>
          )}
        </motion.div>
      )}
    </div>
  );
}
