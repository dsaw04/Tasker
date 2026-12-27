import { useSuspenseQuery } from "@tanstack/react-query";
import { isToday } from "date-fns";
import { ClipboardList, FileSearch } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useRef } from "react";
import { SidebarContent } from "@/components/sidebar-content";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { toDayKey } from "@/lib/dates";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import { tasksQuery } from "./api";
import {
  getInitialDay,
  getPeriod,
  type DayFilterProps,
} from "./calendar-days";
import { CreateTaskButton } from "./components/create-task-dialog";
import { FilterBar } from "./components/filter-bar";
import { PageSizeMenu } from "./components/page-size-menu";
import { SearchInput } from "./components/search-input";
import { SelectionActions } from "./components/selection-actions";
import { SidebarCalendar } from "./components/sidebar-calendar";
import { TaskList } from "./components/task-list";
import { TaskPagination } from "./components/task-pagination";
import { WeekStrip } from "./components/week-strip";
import { useCompletions } from "./completions-context";
import { getTaskView, isSelectable } from "./task-view";
import { useHidesOnScroll } from "./use-hides-on-scroll";
import { useNow } from "./use-now";
import { usePageSize } from "./use-preferences";
import { useTaskFilters } from "./use-task-filters";
import { useTaskSelection } from "./use-task-selection";
import type { Task } from "./types";

/** The height of the filter bar and the space around it on phones. */
const PHONE_BAR_HEIGHT = 64;

export default function TasksPage() {
  const { data: allTasks } = useSuspenseQuery(tasksQuery);
  const { completions, complete } = useCompletions();
  const { filters, setFilters, getPageLink } = useTaskFilters();
  const [pageSize, setPageSize] = usePageSize();
  const now = useNow(60_000);
  const hasSidebar = useMediaQuery("(min-width: 64rem)");
  const isPhone = !useMediaQuery("(min-width: 48rem)");

  const tasks = useMemo(() => {
    const hiddenIds = new Set(
      completions
        .filter(({ isHidden }) => isHidden)
        .flatMap(({ tasks }) => tasks.map(({ _id }) => _id)),
    );
    return allTasks.filter((task) => !hiddenIds.has(task._id));
  }, [allTasks, completions]);
  // Smaller screens only have room for the week strip.
  const calendarView = hasSidebar ? filters.view : "week";
  const shownDay = getInitialDay(filters.date ?? filters.shownDay);
  const period = getPeriod(calendarView, shownDay);
  const periodStart = period.start.getTime();
  const view = getTaskView(tasks, filters, period, now, pageSize);
  const isDone = ({ _id }: Task) =>
    completions.some(({ tasks }) => tasks.some((task) => task._id === _id));
  const selection = useTaskSelection(
    view.allTasks.filter((task) => isSelectable(task) && !isDone(task))
  );
  const taskDays = useMemo(
    () => new Set(tasks.map((task) => toDayKey(task.date))),
    [tasks],
  );

  // Only the list scrolls. Start at its top whenever it shows something else.
  const scroller = useRef<HTMLDivElement>(null);
  const shownKinds = filters.kinds.join();
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [
    view.page,
    pageSize,
    filters.search,
    shownKinds,
    filters.date,
    filters.sort,
    periodStart,
    calendarView,
  ]);

  const isScrollingDown = useHidesOnScroll(scroller, PHONE_BAR_HEIGHT);

  const dayFilter: DayFilterProps = {
    taskDays,
    selectedDay: filters.date,
    // Without a selected day, the calendar stays where it is.
    onSelect: (date) =>
      setFilters({ date, shownDay: date ? null : toDayKey(shownDay) }),
    shownDay,
    onShow: (day) =>
      setFilters(
        { date: null, shownDay: isToday(day) ? null : toDayKey(day) },
        // Synchronous, so that quick clicks on the arrows all count.
        { replace: true, flushSync: true }
      ),
  };

  const pagination = view.pageCount > 1 && (
    <TaskPagination
      page={view.page}
      pageCount={view.pageCount}
      getPageLink={getPageLink}
    />
  );
  const pageSizeMenu = (
    <PageSizeMenu
      value={pageSize}
      onChange={(size) => {
        setPageSize(size);
        // Back to the first page, as every page now differs.
        setFilters({}, { replace: true });
      }}
    />
  );

  const setSearch = (search: string) =>
    // Synchronous, because the URL is what drives this text box.
    setFilters({ search }, { replace: true, flushSync: true });
  const selectionActions = (
    <SelectionActions
      tasks={selection.tasks}
      onComplete={() => {
        complete(selection.tasks);
        selection.stop();
      }}
      onEnd={selection.stop}
    />
  );
  const filterBar = (
    <FilterBar
      isPhone={isPhone}
      filters={filters}
      onSearch={setSearch}
      onFilter={setFilters}
      selection={{ ...selection, count: selection.tasks.length }}
      actions={selectionActions}
    />
  );

  return (
    <>
      {hasSidebar ? (
        <SidebarContent>
          <SidebarCalendar
            view={calendarView}
            onViewChange={(view) => setFilters({ view }, { replace: true })}
            {...dayFilter}
          />
        </SidebarContent>
      ) : (
        <WeekStrip {...dayFilter} />
      )}

      <main
        data-fills-screen
        className="flex w-full min-w-0 flex-1 flex-col px-5 pt-6 md:gap-5 md:px-10 md:pt-12 lg:self-stretch lg:pt-18 xl:px-18"
      >
        <div className="flex items-center justify-between gap-3 md:gap-6">
          <h1 className="text-3xl/[1.15] font-semibold tracking-[-0.03em] md:text-4xl/[1.15] lg:text-[40px]/[1.15]">
            Upcoming
          </h1>
          {isPhone ? (
            <SearchInput
              value={filters.search}
              onChange={setSearch}
              className="max-w-44.5"
            />
          ) : (
            <CreateTaskButton />
          )}
        </div>

        {/* Its minimum height lets very short screens scroll as a whole. */}
        <div className="@container flex min-h-62 shrink grow basis-62 flex-col">
          {!isPhone && <div className="mb-3 flex-none">{filterBar}</div>}
          {/* Reaches the edges of the page, so nothing in a row is cut off. */}
          <motion.div
            ref={scroller}
            layoutScroll
            className="-mx-5 min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 max-md:scroll-pt-16 [scrollbar-color:var(--border-strong)_transparent] [scrollbar-width:thin] md:-mx-10 md:px-10 xl:-mx-18 xl:px-18"
          >
            {/* As wide as the title, with or without a scrollbar. */}
            <div className="w-[100cqw]">
              {isPhone && (
                <div
                  className={cn(
                    "sticky top-0 z-10 -mx-5 bg-background px-5 pt-3 pb-1 transition-transform duration-180 has-[:focus-visible]:translate-y-0 motion-reduce:transition-none",
                    isScrollingDown &&
                      !selection.isActive &&
                      "-translate-y-full"
                  )}
                >
                  {filterBar}
                </div>
              )}
              <TaskList
                tasks={view.tasks}
                now={now}
                isDone={isDone}
                onDone={(task) => complete([task])}
                selection={selection.isActive ? selection : undefined}
              />
              {isPhone && view.tasks.length > 0 && (
                <motion.div
                  layout="position"
                  className="flex flex-wrap items-center justify-center gap-x-3 py-3"
                >
                  {pageSizeMenu}
                  {pagination}
                </motion.div>
              )}
              {view.tasks.length === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {tasks.length === 0 ? (
                    <Empty>
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <ClipboardList />
                        </EmptyMedia>
                        <EmptyTitle className="text-base">
                          No pending tasks!
                        </EmptyTitle>
                        <EmptyDescription>
                          Add a task and it will show up here.
                        </EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  ) : !filters.search.trim() &&
                    !filters.date &&
                    filters.kinds.length === 0 ? (
                    <Empty>
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <ClipboardList />
                        </EmptyMedia>
                        <EmptyTitle className="text-base">
                          No tasks in this {calendarView}
                        </EmptyTitle>
                        <EmptyDescription>
                          Choose another {calendarView} to see its tasks.
                        </EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  ) : (
                    <Empty>
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <FileSearch />
                        </EmptyMedia>
                        <EmptyTitle className="text-base">
                          No matching tasks
                        </EmptyTitle>
                        <EmptyDescription>
                          Try another search, filter, day or {calendarView}.
                        </EmptyDescription>
                      </EmptyHeader>
                      <EmptyContent>
                        <Button
                          variant="outline"
                          size="xl"
                          className="border-border-strong hover:bg-surface"
                          onClick={() =>
                            setFilters({
                              search: "",
                              kinds: [],
                              date: null,
                              shownDay: toDayKey(shownDay),
                            })
                          }
                        >
                          Clear filters
                        </Button>
                      </EmptyContent>
                    </Empty>
                  )}
                </motion.div>
              )}
            </div>
          </motion.div>
          {isPhone && selection.isActive && (
            // Takes the place of the bottom bar.
            <motion.div
              data-selection-bar
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.14 }}
              className="-mx-5 flex h-19 flex-none items-center border-t px-3 pb-1.5"
            >
              {selectionActions}
            </motion.div>
          )}
          {!isPhone && view.tasks.length > 0 && (
            <div className="-ml-3 flex flex-none items-center justify-between py-6">
              {pageSizeMenu}
              {pagination}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
