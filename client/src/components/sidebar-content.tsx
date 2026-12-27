import { useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { SidebarSlotContext } from "./sidebar-slot";

/** Lets a page add something of its own to the sidebar, below the pages. */
export function SidebarContent({ children }: { children: ReactNode }) {
  const slot = useContext(SidebarSlotContext);
  if (!slot) return null;

  return createPortal(
    <div className="mt-4.5 mb-6 border-t border-border-strong/70 pt-5">
      {children}
    </div>,
    slot
  );
}
