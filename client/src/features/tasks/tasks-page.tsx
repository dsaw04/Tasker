import { useSuspenseQuery } from "@tanstack/react-query";
import { isToday } from "date-fns";
import { ClipboardList, FileSearch, ListChecks } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { AppShell } from "@/components/app-shell";
import { IconButton } from "@/components/icon-button";
import { SettingsLink } from "@/components/settings-link";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { useLogout } from "@/features/auth/api";
import { toDayKey } from "@/lib/dates";
import { useMediaQuery } from "@/lib/use-media-query";
import { tasksQuery } from "./api";
import {
  getInitialDay,
  getPeriod,
  type DayFilterProps,
} from "./calendar-days";
import { CreateTaskButton, CreateTaskDialog } from "./components/create-task-dialog";
import { LogoutButton } from "./components/logout-button";
import { PageSizeMenu } from "./components/page-size-menu";
import { SearchInput } from "./components/search-input";
import { SelectionBar } from "./components/selection-bar";
import { SortMenu } from "./components/sort-menu";
import { TaskCompletion } from "./components/task-completion";
import { TaskList } from "./components/task-list";
import { TaskPagination } from "./components/task-pagination";
import { TaskSidebar } from "./components/task-sidebar";
import { WeekStrip } from "./components/week-strip";
import { getTaskView, isSelectable } from "./task-view";
import { useNow } from "./use-now";
import { usePageSize } from "./use-preferences";
import { useTaskCompletions } from "./use-task-completions";
import { useTaskFilters } from "./use-task-filters";
import { useTaskSelection } from "./use-task-selection";
import type { Task } from "./types";

export default function TasksPage() {
  const { data: allTasks } = useSuspenseQuery(tasksQuery);
  const { completions, start, hide, remove } = useTaskCompletions();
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
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [
    view.page,
    pageSize,
    filters.search,
    filters.date,
    filters.sort,
    periodStart,
    calendarView,
  ]);

  // Ticked tasks still have to reach the server before the session ends.
  const logout = useLogout();
  const { mutate: logOut } = logout;
  const [isLeaving, setIsLeaving] = useState(false);
  useEffect(() => {
    if (!isLeaving || completions.length > 0) return;
    setIsLeaving(false);
    logOut();
  }, [isLeaving, completions.length, logOut]);

  const logoutProps = {
    isPending: isLeaving || logout.isPending,
    onLogout: () => setIsLeaving(true),
  };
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

  return (
    <CreateTaskDialog selectedDay={filters.date}>
      <AppShell className="h-dvh">
        {hasSidebar ? (
          <TaskSidebar
            logoutProps={logoutProps}
            view={calendarView}
            onViewChange={(view) => setFilters({ view }, { replace: true })}
            {...dayFilter}
          />
        ) : (
          <>
            <AppHeader
              actions={
                <>
                  <SettingsLink />
                  <LogoutButton {...logoutProps} />
                </>
              }
            />
            <WeekStrip {...dayFilter} />
          </>
        )}

        <main className="flex w-full min-w-0 flex-1 flex-col gap-4 px-5 pt-6 md:gap-7 md:px-10 md:pt-12 lg:gap-8 lg:self-stretch lg:pt-18 xl:px-18">
          <div className="flex items-center justify-between gap-3 md:gap-6">
            <div className="flex items-center gap-0.5">
              <h1 className="text-3xl/[1.15] font-semibold tracking-[-0.03em] md:text-4xl/[1.15] lg:text-[40px]/[1.15]">
                Upcoming
              </h1>
              <SortMenu
                value={filters.sort}
                onChange={(sort) => setFilters({ sort })}
                select={
                  isPhone && !selection.isActive && selection.maxCount > 0
                    ? {
                        triggerRef: selection.triggerRef,
                        onSelect: selection.start,
                      }
                    : undefined
                }
              />
              {!isPhone && (
                <IconButton
                  ref={selection.triggerRef}
                  variant="ghost"
                  size="icon-xl"
                  label="Select tasks"
                  aria-pressed={selection.isActive}
                  className="aria-pressed:bg-muted"
                  disabled={!selection.isActive && selection.maxCount === 0}
                  onClick={selection.isActive ? selection.stop : selection.start}
                >
                  <ListChecks className="size-5.5" strokeWidth={1.75} />
                </IconButton>
              )}
            </div>
            <div className="flex min-w-0 flex-1 justify-end gap-3">
              <SearchInput
                value={filters.search}
                onChange={(search) =>
                  // Synchronous, because the URL is what drives this text box.
                  setFilters({ search }, { replace: true, flushSync: true })
                }
              />
              {!isPhone && <CreateTaskButton />}
            </div>
          </div>

          {/* Its minimum height lets very short screens scroll as a whole. */}
          <div className="@container flex min-h-50 shrink grow basis-50 flex-col">
            {/* Reaches the edges of the page, so nothing in a row is cut off. */}
            <motion.div
              ref={scroller}
              layoutScroll
              className="-mx-5 min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 [scrollbar-color:var(--border-strong)_transparent] [scrollbar-width:thin] md:-mx-10 md:px-10 xl:-mx-18 xl:px-18"
            >
              {/* As wide as the title, with or without a scrollbar. */}
              <div className="w-[100cqw]">
                <TaskList
                  tasks={view.tasks}
                  now={now}
                  isDone={isDone}
                  onDone={(task) => start([task])}
                  selection={selection.isActive ? selection : undefined}
                />
                {isPhone && view.tasks.length > 0 && (
                  <motion.div
                    layout="position"
                    className="flex flex-wrap items-center justify-center gap-x-3 py-3"
                  >
                    {pageSizeMenu}
                    {/* Its usual place is taken by what to do with them. */}
                    {selection.isActive && pagination}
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
                    ) : !filters.search.trim() && !filters.date ? (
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
                            Try another search, day or {calendarView}.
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
            {selection.isActive && (
              <SelectionBar
                tasks={selection.tasks}
                maxCount={selection.maxCount}
                onSelectAll={selection.selectAll}
                onClear={selection.clear}
                onComplete={() => {
                  start(selection.tasks);
                  selection.stop();
                }}
                onEnd={selection.stop}
              />
            )}
            {isPhone ? (
              !selection.isActive && (
                <div className="-mx-5 flex flex-none items-center gap-3 border-t px-5 pt-3 pb-5">
                  {pagination}
                  <CreateTaskButton />
                </div>
              )
            ) : (
              view.tasks.length > 0 && (
                <div className="-ml-3 flex flex-none items-center justify-between py-6">
                  {pageSizeMenu}
                  {pagination}
                </div>
              )
            )}
          </div>
        </main>

        {completions.map(({ id, tasks }) => (
          <TaskCompletion
            key={id}
            id={id}
            tasks={tasks}
            isUrgent={isLeaving}
            onHide={hide}
            onSettled={remove}
          />
        ))}
      </AppShell>
    </CreateTaskDialog>
  );
}
