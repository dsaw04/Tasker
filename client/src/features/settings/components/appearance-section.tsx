import { SegmentedControl } from "@/components/segmented-control";
import { useTheme } from "@/features/theme/theme";
import { SettingRow, SettingsSection } from "./settings-section";

const THEME_OPTIONS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
] as const;

export function AppearanceSection() {
  const { theme, setTheme } = useTheme();

  return (
    <SettingsSection id="appearance">
      <SettingRow isStacked label="Theme">
        <SegmentedControl
          label="Theme"
          options={THEME_OPTIONS}
          value={theme}
          onChange={setTheme}
          className="flex-none bg-muted md:w-66"
        />
      </SettingRow>
    </SettingsSection>
  );
}
