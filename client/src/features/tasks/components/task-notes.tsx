import { ExternalLink, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Task } from "../types";
import { LinkedText } from "./linked-text";
import { UpdateTaskDialog } from "./update-task-dialog";

/** What a long note shows at first, in pixels: 8 lines. */
const CUT_HEIGHT = 192;
/** Hiding less than this isn't worth a button. */
const MIN_HIDDEN_HEIGHT = 48;

const ACTION_CLASS =
  "-ml-2.5 h-11 gap-1.5 rounded-lg px-2.5 text-primary hover:text-primary-hover md:h-8";

function NotesText({ id, notes }: { id: string; notes: string }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [height, setHeight] = useState(0);
  const text = useRef<HTMLDivElement>(null);
  const isLong = height > CUT_HEIGHT + MIN_HIDDEN_HEIGHT;

  useEffect(() => {
    const element = text.current!;
    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        id={id}
        className={cn(
          "overflow-hidden transition-[max-height] duration-[260ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
          isLong &&
            !isExpanded &&
            "mask-[linear-gradient(#000_60%,transparent)]"
        )}
        style={{
          maxHeight: isLong ? (isExpanded ? height : CUT_HEIGHT) : undefined,
        }}
      >
        <div
          ref={text}
          className="text-[15px]/6 wrap-anywhere whitespace-pre-wrap"
        >
          <LinkedText>{notes}</LinkedText>
        </div>
      </div>
      {isLong && (
        <Button
          variant="ghost"
          className={cn(ACTION_CLASS, "mt-1 -mb-2.5 self-start md:-mb-1.5")}
          aria-expanded={isExpanded}
          aria-controls={id}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? "Show less" : "Show more"}
        </Button>
      )}
    </>
  );
}

interface TaskNotesProps {
  /** For the `aria-controls` of the button that opens the notes. */
  id: string;
  task: Task;
  notes: string;
  isOpen: boolean;
}

/** The notes below a task. They slide open, and move the tasks below along. */
export function TaskNotes({ id, task, notes, isOpen }: TaskNotesProps) {
  const { googleEvent } = task;

  return (
    <div
      id={id}
      role="region"
      aria-label={`Notes for ${task.description}`}
      className={cn(
        "grid [transition:grid-template-rows_.22s_cubic-bezier(.2,0,0,1),opacity_.16s_ease,visibility_.22s] motion-reduce:[transition:none]",
        isOpen
          ? "visible grid-rows-[1fr] opacity-100"
          : "invisible grid-rows-[0fr] opacity-0"
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div
          className={cn(
            "mb-3.5 flex flex-col rounded-xl bg-surface px-3.5 pb-3.5 md:mb-4 md:ml-42 md:max-w-155 md:px-4.5",
            googleEvent ? "pt-1 md:pt-2" : "pt-3.5"
          )}
        >
          {googleEvent && (
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <span className="flex items-center gap-2 text-sm/5 text-muted-foreground">
                <img
                  src="/assets/google-color.svg"
                  alt=""
                  className="size-3.5 flex-none"
                />
                From Google Calendar
              </span>
              <Button
                asChild
                variant="ghost"
                className={cn(ACTION_CLASS, "-mr-2.5 ml-0")}
              >
                <a href={googleEvent.link} target="_blank" rel="noreferrer">
                  {googleEvent.reply ? "Open in Google" : "Edit in Google"}
                  <ExternalLink className="size-3.75" strokeWidth={1.75} />
                </a>
              </Button>
            </div>
          )}
          <NotesText id={`${id}-text`} notes={notes} />
          {!googleEvent && (
            <UpdateTaskDialog
              task={task}
              startsWithNotes
              trigger={
                <Button
                  variant="ghost"
                  className={cn(
                    ACTION_CLASS,
                    "mt-1 -mb-2.5 self-start md:-mb-1"
                  )}
                >
                  <Pencil className="size-3.75" strokeWidth={1.75} />
                  Edit notes
                </Button>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
