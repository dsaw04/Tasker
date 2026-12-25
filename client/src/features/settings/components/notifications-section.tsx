import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useAccount, useUpdateSettings, type DailyEmailSettings } from "../api";
import { getDeviceTimeZone, getTimeZoneOptions } from "../time-zones";
import { SettingRow, SettingsSection } from "./settings-section";
import { SettingsSelect } from "./settings-select";

export function NotificationsSection() {
  const { email, settings } = useAccount();
  const { time, timeZone, isEnabled } = settings.dailyEmail;
  const { mutate } = useUpdateSettings();
  const update = (dailyEmail: Partial<DailyEmailSettings>) =>
    mutate({ dailyEmail });
  /** Saved on leaving the field, as every key pressed is a different time. */
  const [draftTime, setDraftTime] = useState<string | null>(null);
  const isEmailOn = isEnabled && email !== null;
  const shownTimeZone = timeZone ?? getDeviceTimeZone();
  // The controls fade themselves as well once they're disabled.
  const textClass = cn(
    "transition-opacity",
    !isEmailOn && "*:first:opacity-50"
  );

  // The server can't know the time zone, and would keep using UTC.
  const hasSentTimeZone = useRef(false);
  useEffect(() => {
    if (timeZone !== null || email === null || hasSentTimeZone.current) return;
    hasSentTimeZone.current = true;
    mutate({ dailyEmail: { timeZone: getDeviceTimeZone() } });
  }, [timeZone, email, mutate]);

  return (
    <SettingsSection id="notifications">
      <SettingRow
        label="Daily email"
        description={
          email === null ? "Your account has no email address." : undefined
        }
      >
        <Switch
          aria-label="Daily email"
          checked={isEmailOn}
          disabled={email === null}
          onCheckedChange={(isEnabled) => update({ isEnabled })}
        />
      </SettingRow>
      <SettingRow isStacked label="Send at" className={textClass}>
        <Input
          type="time"
          aria-label="Send daily email at"
          className="h-11 flex-none rounded-[10px] px-3.5 text-[15px] md:w-58 md:text-[15px]"
          value={draftTime ?? time}
          disabled={!isEmailOn}
          onChange={(event) => setDraftTime(event.target.value)}
          onBlur={() => {
            if (draftTime && draftTime !== time) update({ time: draftTime });
            setDraftTime(null);
          }}
        />
      </SettingRow>
      <SettingRow
        isStacked
        label="Time zone"
        description={
          shownTimeZone === getDeviceTimeZone()
            ? "Detected from your device"
            : undefined
        }
        className={textClass}
      >
        <SettingsSelect
          label="Time zone"
          options={getTimeZoneOptions(shownTimeZone)}
          value={shownTimeZone}
          onChange={(timeZone) => update({ timeZone })}
          disabled={!isEmailOn}
        />
      </SettingRow>
    </SettingsSection>
  );
}
