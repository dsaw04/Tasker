import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

interface SettingsHeadingProps {
  title: string;
  /** The page that this one belongs to. */
  back?: { to: string; label: string };
}

export function SettingsHeading({ title, back }: SettingsHeadingProps) {
  return (
    <div className="flex items-center gap-1 md:flex-col md:items-start md:gap-2">
      {back && (
        <Button
          asChild
          variant="ghost"
          size="xl"
          className="-ml-3 flex-none gap-2.5 px-3 text-[15px] text-muted-foreground max-md:w-11"
        >
          <Link to={back.to}>
            <ArrowLeft className="size-4.75" strokeWidth={1.75} />
            {/* Icon only on phones; the label stays for screen readers. */}
            <span className="max-md:sr-only">{back.label}</span>
          </Link>
        </Button>
      )}
      <h1 className="text-[26px]/[1.15] font-semibold tracking-[-0.03em] text-balance sm:text-3xl/[1.15] md:text-4xl/[1.15] lg:text-[40px]/[1.15]">
        {title}
      </h1>
    </div>
  );
}
