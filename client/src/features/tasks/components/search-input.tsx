import { Search } from "lucide-react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function SearchInput({ value, onChange, className }: SearchInputProps) {
  return (
    <InputGroup className={cn("h-11 rounded-[10px]", className)}>
      <InputGroupInput
        type="search"
        aria-label="Search tasks"
        placeholder="Search"
        className="h-full max-[23rem]:pl-3! max-[23rem]:[&::-webkit-search-cancel-button]:hidden md:text-base"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {/* Very narrow phones need the space to type in. */}
      <InputGroupAddon className="pl-3.5 pr-1 max-[23rem]:hidden">
        <Search className="size-4.5" strokeWidth={1.75} />
      </InputGroupAddon>
    </InputGroup>
  );
}
