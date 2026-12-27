import { createContext } from "react";

/** Where `SidebarContent` goes. Null while there is no sidebar. */
export const SidebarSlotContext = createContext<HTMLElement | null>(null);
