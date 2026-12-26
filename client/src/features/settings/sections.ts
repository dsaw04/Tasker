export const SECTIONS = [
  { id: "profile", title: "Profile" },
  { id: "appearance", title: "Appearance" },
  { id: "tasks", title: "Tasks" },
  { id: "notifications", title: "Notifications" },
  { id: "google-calendar", title: "Google Calendar" },
  { id: "account", title: "Account" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];
