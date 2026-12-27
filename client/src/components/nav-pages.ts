import { CircleCheck, type LucideIcon } from "lucide-react";

interface NavPage {
  to: string;
  name: string;
  icon: LucideIcon;
}

/**
 * The pages in the sidebar, the header of tablets and the bottom bar of phones.
 * Up to five fit. Settings isn't one of them, as it is in the account menu.
 */
export const NAV_PAGES: NavPage[] = [
  { to: "/", name: "Tasks", icon: CircleCheck },
];
