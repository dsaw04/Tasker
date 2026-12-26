import { ChevronDown, ListChecks } from "lucide-react";
import type { Ref } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SORT_OPTIONS, type SortOption } from "../task-view";

interface SortMenuProps {
  value: SortOption;
  onChange: (value: SortOption) => void;
  /** For phones, which have no room for a button of its own. */
  select?: { triggerRef: Ref<HTMLButtonElement>; onSelect: () => void };
}

export function SortMenu({ value, onChange, select }: SortMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={select?.triggerRef}
          variant="ghost"
          size="icon-xl"
          aria-label={select ? "Sort or select tasks" : "Sort tasks"}
          className="[&>svg]:transition-transform data-[state=open]:[&>svg]:rotate-180"
        >
          <ChevronDown className="size-5.5" strokeWidth={1.75} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-48 rounded-xl p-1.5">
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(option) => onChange(option as SortOption)}
        >
          {SORT_OPTIONS.map((option) => (
            <DropdownMenuRadioItem
              key={option}
              value={option}
              className="h-10 rounded-lg px-3 text-[15px] capitalize"
            >
              {option}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {select && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="h-10 gap-2.5 rounded-lg px-3 text-[15px]"
              onSelect={select.onSelect}
            >
              <ListChecks className="size-4.5" strokeWidth={1.75} />
              Select tasks
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
