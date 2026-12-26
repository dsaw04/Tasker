import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

interface SettingsSelectProps<T extends string> {
  /** Accessible name; the visible one is the row's label. */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}

export function SettingsSelect<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: SettingsSelectProps<T>) {
  return (
    <NativeSelect
      size="xl"
      aria-label={label}
      className="w-full flex-none md:w-58"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as T)}
    >
      {options.map((option) => (
        <NativeSelectOption key={option.value} value={option.value}>
          {option.label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
