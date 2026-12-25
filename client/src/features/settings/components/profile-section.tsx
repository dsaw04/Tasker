import { format } from "date-fns";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { MOCK_USER, showMockToast } from "../mock-data";
import { SettingsButton } from "./settings-button";
import { SettingRow, SettingsSection } from "./settings-section";

const MIN_NAME_LENGTH = 3;
const MAX_NAME_LENGTH = 20;

export function ProfileSection() {
  const [savedName, setSavedName] = useState(MOCK_USER.name);
  const [name, setName] = useState(savedName);
  const newName = name.trim();
  const canSave = newName.length >= MIN_NAME_LENGTH && newName !== savedName;

  return (
    <SettingsSection id="profile">
      <div className="flex items-center gap-4 border-t pt-5 pb-3.5">
        <div
          aria-hidden="true"
          className="flex size-16 flex-none items-center justify-center rounded-full bg-primary text-[26px] font-semibold text-primary-foreground"
        >
          {savedName.charAt(0).toUpperCase()}
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-lg/[25px] font-semibold wrap-anywhere">
            {savedName}
          </span>
          <span className="text-sm/5 text-muted-foreground">
            Member since {format(MOCK_USER.memberSince, "do MMM yyyy")}
          </span>
        </div>
      </div>
      <SettingRow
        isStacked
        label="Name"
        description={`${MIN_NAME_LENGTH} to ${MAX_NAME_LENGTH} characters`}
      >
        <form
          className="flex w-full gap-2.5 md:w-85"
          onSubmit={(event) => {
            event.preventDefault();
            if (!canSave) return;
            setName(newName);
            setSavedName(newName);
            showMockToast("Name saved");
          }}
        >
          <Input
            aria-label="Name"
            autoComplete="nickname"
            maxLength={MAX_NAME_LENGTH}
            className="h-11 rounded-[10px] px-3.5 md:text-base"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <SettingsButton type="submit" disabled={!canSave}>
            Save
          </SettingsButton>
        </form>
      </SettingRow>
      <SettingRow label="Email">
        <span className="min-w-0 text-muted-foreground wrap-anywhere">
          {MOCK_USER.email}
        </span>
      </SettingRow>
    </SettingsSection>
  );
}
