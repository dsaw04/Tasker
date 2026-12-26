export interface GoogleCalendar {
  id: string;
  name: string;
  /** Whether its events become tasks. */
  isShown: boolean;
}

export type CalendarConnection =
  | { state: "off" }
  | {
      /** Expired means that Tasker needs the user to connect again. */
      state: "on" | "expired";
      /** The Google account. */
      email: string;
      isSyncing: boolean;
      /** ISO 8601 timestamp. Null until the first sync is done. */
      lastSyncedAt: string | null;
      /** Empty until the first sync is done. */
      calendars: GoogleCalendar[];
    };
