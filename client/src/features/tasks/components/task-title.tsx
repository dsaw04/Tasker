import { ChevronDown, NotepadText } from "lucide-react";
import { cn } from "@/lib/utils";

/** Longer words have to be able to break on a phone. */
const MAX_UNBROKEN_LENGTH = 20;

interface TaskTitleProps {
  title: string;
  isStruck: boolean;
  /** Opens and closes the notes. Without them, the title isn't a button. */
  notes?: { id: string; isOpen: boolean; onToggle: () => void };
}

export function TaskTitle({ title, isStruck, notes }: TaskTitleProps) {
  // The strike-through is a background, so it can be drawn in.
  const textClass = cn(
    "bg-linear-to-r from-current to-current bg-size-[0%_1.5px] bg-position-[0_55%] bg-no-repeat transition-[background-size,color] duration-300 ease-out",
    isStruck && "bg-size-[100%_1.5px] text-muted-foreground"
  );
  const headingClass =
    "min-w-0 text-base/[23px] font-medium text-pretty wrap-anywhere md:text-[17px]/6";

  if (!notes) {
    return (
      <h2 className={headingClass}>
        <span className={textClass}>{title}</span>
      </h2>
    );
  }

  // The icon stays next to the last word when the title wraps.
  const lastWordStart = title.lastIndexOf(" ") + 1;
  const lastWord = title.slice(lastWordStart);
  return (
    <h2 className={headingClass}>
      <button
        type="button"
        aria-expanded={notes.isOpen}
        aria-controls={notes.id}
        onClick={notes.onToggle}
        className="group/notes -my-2.5 -mr-1 -ml-2 cursor-pointer rounded-lg px-2 py-2.5 text-left transition-colors outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-ring md:my-0 md:py-1.5"
      >
        <span className={textClass}>{title.slice(0, lastWordStart)}</span>
        <span
          className={cn(
            lastWord.length <= MAX_UNBROKEN_LENGTH && "whitespace-nowrap"
          )}
        >
          <span className={textClass}>{lastWord}</span>
          <span className="ml-2 inline-flex items-center gap-0.5 align-[-3px] text-muted-foreground transition-colors group-hover/notes:text-primary">
            <NotepadText className="size-4.25" strokeWidth={1.75} />
            <ChevronDown
              className={cn(
                "size-3.5 transition-transform duration-[220ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
                notes.isOpen && "rotate-180"
              )}
            />
          </span>
        </span>
        <span className="sr-only">, notes</span>
      </button>
    </h2>
  );
}
