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
    };
