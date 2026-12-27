import { NavLink } from "react-router";
import { NAV_PAGES } from "@/components/nav-pages";
import { CreateTaskIconButton } from "@/features/tasks/components/create-task-dialog";

/** The pages and "Add task" on phones. Makes room for the selection bar. */
export function BottomBar() {
  return (
    <div className="sticky bottom-0 z-10 flex h-19 flex-none items-center gap-1.5 border-t bg-background pr-4 pb-1.5 pl-2 group-has-[[data-selection-bar]]/shell:hidden">
      <nav aria-label="Pages" className="flex min-w-0 flex-1">
        {NAV_PAGES.map(({ to, name, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className="group/tab flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.75 rounded-xl text-xs/4 font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current]:font-semibold aria-[current]:text-foreground"
          >
            <span className="flex h-6.5 w-12 items-center justify-center rounded-full transition-colors group-hover/tab:bg-muted group-aria-[current]/tab:bg-track group-aria-[current]/tab:text-primary">
              <Icon className="size-5" strokeWidth={1.75} />
            </span>
            {name}
          </NavLink>
        ))}
      </nav>
      <CreateTaskIconButton />
    </div>
  );
}
