import { ChevronDown } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PAGE_SIZES, type PageSize } from "../task-view";

interface PageSizeMenuProps {
  value: PageSize;
  onChange: (value: PageSize) => void;
}

export function PageSizeMenu({ value, onChange }: PageSizeMenuProps) {
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={trigger}
          variant="ghost"
          size="xl"
          className="gap-1.5 px-2 text-[15px] text-muted-foreground md:px-3 tabular-nums [&>svg]:transition-transform data-[state=open]:[&>svg]:rotate-180"
        >
          {value} per page
          <ChevronDown className="size-4" strokeWidth={1.75} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-40 rounded-xl p-1.5"
        onCloseAutoFocus={(event) => {
          // The list has gone back to its top; don't scroll it down to the button.
          event.preventDefault();
          trigger.current?.focus({ preventScroll: true });
        }}
      >
        <DropdownMenuRadioGroup
          value={String(value)}
          onValueChange={(option) => {
            const size = PAGE_SIZES.find((size) => String(size) === option);
            if (size) onChange(size);
          }}
        >
          {PAGE_SIZES.map((size) => (
            <DropdownMenuRadioItem
              key={size}
              value={String(size)}
              className="h-10 rounded-lg px-3 text-[15px] tabular-nums"
            >
              {size} per page
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
