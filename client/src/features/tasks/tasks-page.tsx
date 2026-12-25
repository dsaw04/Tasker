import { useSuspenseQuery } from "@tanstack/react-query";
import { ClipboardList, FileSearch, Plus } from "lucide-react";
import { useMemo } from "react";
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
import { tasksQuery } from "./api";
import { CreateTaskDialog } from "./components/create-task-dialog";
import { DateSlider } from "./components/date-slider";
import { PageHeader } from "./components/page-header";
import { SearchInput } from "./components/search-input";
import { SortMenu } from "./components/sort-menu";
import { TaskCard } from "./components/task-card";
import { TaskPagination } from "./components/task-pagination";
import { getTaskView } from "./task-view";
import { useNow } from "./use-now";
import { useTaskFilters } from "./use-task-filters";

export default function TasksPage() {
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { filters, setFilters, getPageLink } = useTaskFilters();
  const now = useNow(60_000);
  const view = getTaskView(tasks, filters, now);
  const taskDays = useMemo(
    () => new Set(tasks.map((task) => toDayKey(task.date))),
    [tasks]
  );

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 p-4 md:p-6">
      <PageHeader />
      <DateSlider
        taskDays={taskDays}
        selectedDay={filters.date}
        onSelect={(date) => setFilters({ date })}
      />

      <main className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 py-4 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight">tasker</h1>
          <p className="text-xl text-muted-foreground">sort out your life</p>
        </div>

        <SearchInput
          value={filters.search}
          onChange={(search) =>
            // Synchronous, because the URL is what drives this text box.
            setFilters({ search }, { replace: true, flushSync: true })
          }
        />

        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold tracking-tight">Upcoming</h2>
          <div className="flex gap-2">
            <CreateTaskDialog />
            <SortMenu
              value={filters.sort}
              onChange={(sort) => setFilters({ sort })}
            />
          </div>
        </div>

        {tasks.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ClipboardList />
              </EmptyMedia>
              <EmptyTitle>No pending tasks!</EmptyTitle>
              <EmptyDescription>
                Click the <Plus className="inline size-4" aria-label="plus" />{" "}
                to add a task!
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : view.tasks.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileSearch />
              </EmptyMedia>
              <EmptyTitle>No matching tasks</EmptyTitle>
              <EmptyDescription>
                Try another search or a different day.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                variant="outline"
                onClick={() => setFilters({ search: "", date: null })}
              >
                Clear filters
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <>
            <ul className="flex flex-col gap-4">
              {view.tasks.map((task) => (
                <TaskCard key={task._id} task={task} />
              ))}
            </ul>
            <TaskPagination
              page={view.page}
              pageCount={view.pageCount}
              getPageLink={getPageLink}
            />
          </>
        )}
      </main>
    </div>
  );
}
