import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SettingsHeadingProps {
  title: string;
  backTo: string;
  backLabel: string;
  backClassName?: string;
}

export function SettingsHeading({
  title,
  backTo,
  backLabel,
  backClassName,
}: SettingsHeadingProps) {
  return (
    <div className="flex items-center gap-1 md:flex-col md:items-start md:gap-2">
      <Button
        asChild
        variant="ghost"
        size="xl"
        className={cn(
          "-ml-3 flex-none gap-2.5 px-3 text-[15px] text-muted-foreground max-md:w-11",
          backClassName
        )}
      >
        <Link to={backTo}>
          <ArrowLeft className="size-4.75" strokeWidth={1.75} />
          {/* Icon only on phones; the label stays for screen readers. */}
          <span className="max-md:sr-only">{backLabel}</span>
        </Link>
      </Button>
      <h1 className="text-[26px]/[1.15] font-semibold tracking-[-0.03em] text-balance sm:text-3xl/[1.15] md:text-4xl/[1.15] lg:text-[40px]/[1.15]">
        {title}
      </h1>
    </div>
  );
}
