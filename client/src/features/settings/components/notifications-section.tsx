import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { getDeviceTimeZone, getTimeZoneOptions } from "../time-zones";
import { SettingRow, SettingsSection } from "./settings-section";
import { SettingsSelect } from "./settings-select";

export function NotificationsSection() {
  const [isEmailOn, setIsEmailOn] = useState(true);
  const [time, setTime] = useState("08:00");
  const [timeZone, setTimeZone] = useState(getDeviceTimeZone);
  const [timeZoneOptions] = useState(getTimeZoneOptions);
  // The controls fade themselves as well once they're disabled.
  const textClass = cn(
    "transition-opacity",
    !isEmailOn && "*:first:opacity-50"
  );

  return (
    <SettingsSection id="notifications">
      <SettingRow label="Daily email">
        <Switch
          aria-label="Daily email"
          checked={isEmailOn}
          onCheckedChange={setIsEmailOn}
        />
      </SettingRow>
      <SettingRow isStacked label="Send at" className={textClass}>
        <Input
          type="time"
          aria-label="Send daily email at"
          className="h-11 flex-none rounded-[10px] px-3.5 text-[15px] md:w-58 md:text-[15px]"
          value={time}
          disabled={!isEmailOn}
          onChange={(event) => setTime(event.target.value)}
        />
      </SettingRow>
      <SettingRow
        isStacked
        label="Time zone"
        description={
          timeZone === getDeviceTimeZone()
            ? "Detected from your device"
            : undefined
        }
        className={textClass}
      >
        <SettingsSelect
          label="Time zone"
          options={timeZoneOptions}
          value={timeZone}
          onChange={setTimeZone}
          disabled={!isEmailOn}
        />
      </SettingRow>
    </SettingsSection>
  );
}
