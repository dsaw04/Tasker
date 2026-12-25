import { SHOWS_PREVIEWS } from "./previews";

const ALL_SECTIONS = [
  { id: "profile", title: "Profile", isPreview: false },
  { id: "appearance", title: "Appearance", isPreview: false },
  { id: "tasks", title: "Tasks", isPreview: false },
  { id: "notifications", title: "Notifications", isPreview: false },
  { id: "google-calendar", title: "Google Calendar", isPreview: true },
  { id: "account", title: "Account", isPreview: false },
] as const;

export type SectionId = (typeof ALL_SECTIONS)[number]["id"];

export const SECTIONS = ALL_SECTIONS.filter(
  ({ isPreview }) => SHOWS_PREVIEWS || !isPreview
);
