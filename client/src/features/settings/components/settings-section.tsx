import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SECTIONS, type SectionId } from "../sections";

interface SettingsSectionProps {
  id: SectionId;
  description?: string;
  children: ReactNode;
}

export function SettingsSection({
  id,
  description,
  children,
}: SettingsSectionProps) {
  const headingId = `${id}-heading`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-6 lg:scroll-mt-18"
    >
      <div className="flex flex-col gap-1.5 pb-4">
        <h2
          id={headingId}
          className="text-[22px]/7 font-semibold tracking-[-0.02em]"
        >
          {SECTIONS.find((section) => section.id === id)!.title}
        </h2>
        {description && (
          <p className="text-[15px]/5.5 text-pretty text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}

interface SettingTextProps {
  label: ReactNode;
  description?: ReactNode;
  className?: string;
}

export function SettingText({
  label,
  description,
  className,
}: SettingTextProps) {
  return (
    <div className={cn("flex min-w-0 flex-1 flex-col gap-0.5", className)}>
      <span className="text-base/[23px] font-medium wrap-anywhere">
        {label}
      </span>
      {description && (
        <span className="text-sm/5 text-pretty text-muted-foreground">
          {description}
        </span>
      )}
    </div>
  );
}

interface SettingRowProps extends SettingTextProps {
  /** Puts a wide control below its label on phones. */
  isStacked?: boolean;
  children: ReactNode;
}

/** A setting's name on the left and its control on the right. */
export function SettingRow({
  isStacked,
  className,
  children,
  ...text
}: SettingRowProps) {
  return (
    <div
      className={cn(
        "flex min-h-18 items-center gap-6 border-t py-3.5",
        isStacked &&
          "max-md:flex-col max-md:items-stretch max-md:justify-center max-md:gap-2.5",
        className
      )}
    >
      <SettingText {...text} className={cn(isStacked && "max-md:flex-none")} />
      {children}
    </div>
  );
}
