import { Check, ListFilter, X } from "lucide-react";
import { useRef, useState } from "react";
import { IconButton } from "@/components/icon-button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { TASK_KIND_LABELS, TASK_KINDS, type TaskKind } from "../task-view";
import { FilterBarButton } from "./filter-bar-button";
import { TaskBadge } from "./task-badge";

interface FilterMenuProps {
  value: TaskKind[];
  onChange: (value: TaskKind[]) => void;
  isPhone: boolean;
}

/** Narrows the list down to some kinds of tasks, once "Show" is chosen. */
export function FilterMenu({ value, onChange, isPhone }: FilterMenuProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState(value);
  const isOn = value.length > 0;
  const labels = value.map((kind) => TASK_KIND_LABELS[kind]).join(", ");
  const isSeveral = value.length > 1;

  return (
    <>
      <DropdownMenu onOpenChange={(isOpen) => isOpen && setDraft(value)}>
        <DropdownMenuTrigger asChild>
          <FilterBarButton
            ref={trigger}
            icon={ListFilter}
            isOn={isOn}
            aria-label={
              isOn
                ? `${isSeveral ? `${value.length} filters` : "Filter"}: ${labels}`
                : undefined
            }
          >
            <span className="truncate">
              {isSeveral ? `${value.length} filters` : labels || "Filter"}
            </span>
          </FilterBarButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={isPhone ? "center" : "end"}
          sideOffset={isPhone ? 6 : 10}
          className="w-56 rounded-xl p-1.5"
        >
          {TASK_KINDS.map((kind) => {
            const isChecked = draft.includes(kind);

            return (
              <DropdownMenuCheckboxItem
                key={kind}
                checked={isChecked}
                onCheckedChange={() =>
                  setDraft(
                    TASK_KINDS.filter((other) =>
                      other === kind ? !isChecked : draft.includes(other)
                    )
                  )
                }
                // Stays open, as several can be chosen.
                onSelect={(event) => event.preventDefault()}
                className="h-11 gap-3 rounded-lg px-3 text-[15px] [&>[data-slot=dropdown-menu-checkbox-item-indicator]]:hidden"
              >
                <span
                  className={cn(
                    "flex size-5.5 flex-none items-center justify-center rounded-md border-[1.75px]",
                    isChecked
                      ? "border-primary bg-primary"
                      : "border-input bg-background"
                  )}
                >
                  {isChecked && (
                    // Important, because highlighted items recolour even paths.
                    <Check
                      className="size-3.5 text-primary-foreground! *:text-primary-foreground!"
                      strokeWidth={3}
                    />
                  )}
                </span>
                {kind === "google" ? (
                  <span className="flex items-center gap-2">
                    <img
                      src="/assets/google-color.svg"
                      alt=""
                      className="size-3.5 flex-none"
                    />
                    {TASK_KIND_LABELS[kind]}
                  </span>
                ) : (
                  <TaskBadge tone={kind}>{TASK_KIND_LABELS[kind]}</TaskBadge>
                )}
              </DropdownMenuCheckboxItem>
            );
          })}
          <DropdownMenuSeparator className="-mx-1.5 my-1.5" />
          <div className="flex gap-1.5 p-0.5">
            <DropdownMenuItem
              className="h-10.5 flex-1 justify-center rounded-lg text-[15px] font-medium focus:bg-surface"
              onSelect={() => onChange([])}
            >
              Clear
            </DropdownMenuItem>
            <DropdownMenuItem
              className="h-10.5 flex-1 justify-center rounded-lg bg-primary text-[15px] font-medium text-primary-foreground focus:bg-primary-hover focus:text-primary-foreground"
              onSelect={() => onChange(draft)}
            >
              Show
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      {isOn && !isPhone && (
        <IconButton
          variant="ghost"
          size="icon-xl"
          label="Clear filter"
          className="size-10 text-muted-foreground"
          onClick={() => {
            onChange([]);
            // This button is about to go away.
            trigger.current?.focus();
          }}
        >
          <X className="size-4.25" strokeWidth={1.75} />
        </IconButton>
      )}
    </>
  );
}
