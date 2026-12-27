import { ArrowUpDown, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SORT_OPTIONS, type SortOption } from "../task-view";
import { FilterBarButton } from "./filter-bar-button";

interface SortMenuProps {
  value: SortOption;
  onChange: (value: SortOption) => void;
  isPhone: boolean;
}

export function SortMenu({ value, onChange, isPhone }: SortMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <FilterBarButton icon={ArrowUpDown} aria-label={`Sort: ${value}`}>
          {isPhone ? (
            "Sort"
          ) : (
            <>
              <span className="capitalize">{value}</span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </>
          )}
        </FilterBarButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={isPhone ? "start" : "end"}
        sideOffset={isPhone ? 6 : 10}
        className="w-52 rounded-xl p-1.5"
      >
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(option) => onChange(option as SortOption)}
        >
          {SORT_OPTIONS.map((option) => (
            <DropdownMenuRadioItem
              key={option}
              value={option}
              className="h-11 rounded-lg px-3 text-[15px] capitalize"
            >
              {option}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
