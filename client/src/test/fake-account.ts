import type { Account } from "@/features/settings/api";

export const makeAccount = (changes: Partial<Account> = {}): Account => ({
  name: "Dana",
  email: "dana@example.com",
  memberSince: "2026-01-02T12:00:00",
  role: "user",
  hasPassword: true,
  providers: [],
  settings: {
    taskRetention: "month",
    dailyEmail: { isEnabled: true, time: "08:00", timeZone: "Europe/London" },
  },
  ...changes,
});
