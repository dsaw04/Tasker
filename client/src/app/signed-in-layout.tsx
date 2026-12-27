import { useState } from "react";
import { Outlet } from "react-router";
import { AppHeader } from "@/components/app-header";
import { AppShell } from "@/components/app-shell";
import { AppSidebar } from "@/components/app-sidebar";
import { BottomBar } from "@/components/bottom-bar";
import { SidebarSlotContext } from "@/components/sidebar-slot";
import { CompletionsProvider } from "@/features/tasks/components/completions-provider";
import { CreateTaskDialog } from "@/features/tasks/components/create-task-dialog";
import { useTaskFilters } from "@/features/tasks/use-task-filters";
import { useMediaQuery } from "@/lib/use-media-query";

/** The navigation, which stays in place while the page next to it changes. */
export default function SignedInLayout() {
  const hasSidebar = useMediaQuery("(min-width: 64rem)");
  const isPhone = !useMediaQuery("(min-width: 48rem)");
  const { filters } = useTaskFilters();
  const [sidebarSlot, setSidebarSlot] = useState<HTMLElement | null>(null);

  return (
    <CompletionsProvider>
      <CreateTaskDialog selectedDay={filters.date}>
        <AppShell>
          {hasSidebar ? (
            <AppSidebar slotRef={setSidebarSlot} />
          ) : (
            <AppHeader hasPages={!isPhone} />
          )}
          <SidebarSlotContext value={sidebarSlot}>
            <Outlet />
          </SidebarSlotContext>
          {isPhone && <BottomBar />}
        </AppShell>
      </CreateTaskDialog>
    </CompletionsProvider>
  );
}
