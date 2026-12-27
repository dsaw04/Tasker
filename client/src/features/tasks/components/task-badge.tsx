import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Important, because highlighted menu items recolour everything in them.
const TONE_CLASSES = {
  "to-do": "bg-to-do text-to-do-foreground!",
  "check-in": "bg-check-in text-check-in-foreground!",
  overdue: "bg-overdue text-overdue-foreground!",
  neutral: "bg-muted text-foreground!",
  muted: "bg-muted text-muted-foreground!",
};

interface TaskBadgeProps {
  tone: keyof typeof TONE_CLASSES;
  children: ReactNode;
}

/** Says what is special about a task. */
export function TaskBadge({ tone, children }: TaskBadgeProps) {
  return (
    <Badge
      className={cn(
        "h-6 rounded-md border-0 px-2 text-[13px]/4.5",
        TONE_CLASSES[tone]
      )}
    >
      {children}
    </Badge>
  );
}
