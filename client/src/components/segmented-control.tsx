import { motion } from "motion/react";
import { useId } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

interface SegmentedControlProps<T extends string> {
  /** Accessible name of the group. */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  itemClassName?: string;
}

/** Picks one of a few options; the highlight slides to the selected one. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
  itemClassName,
}: SegmentedControlProps<T>) {
  const highlightId = useId();

  return (
    <ToggleGroup
      type="single"
      aria-label={label}
      spacing={1}
      value={value}
      // Radix reports "" when the selected option is pressed again.
      onValueChange={(next) => next && onChange(next as T)}
      className={cn("w-full rounded-[11px] bg-track p-1", className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className={cn(
            "relative isolate h-9 flex-1 text-[15px] hover:bg-transparent data-[state=on]:bg-transparent",
            itemClassName
          )}
        >
          {option.value === value && (
            <motion.span
              layoutId={highlightId}
              className="absolute inset-0 -z-10 bg-background shadow-[0_1px_3px_rgb(16_32_24/0.18)]"
              // Inline, so Motion can correct it while the highlight stretches.
              style={{ borderRadius: 8 }}
            />
          )}
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
