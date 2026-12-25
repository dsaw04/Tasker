import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { THEMES, useTheme, type Theme } from "./theme";

const THEME_ICONS = { light: Sun, dark: Moon, system: Monitor };

export function ThemeMenu() {
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xl"
          aria-label="Change theme"
          className="text-muted-foreground"
        >
          <Sun className="dark:hidden" strokeWidth={1.75} />
          <Moon className="hidden dark:block" strokeWidth={1.75} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40 rounded-xl p-1.5">
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(option) => setTheme(option as Theme)}
        >
          {THEMES.map((option) => {
            const Icon = THEME_ICONS[option];

            return (
              <DropdownMenuRadioItem
                key={option}
                value={option}
                className="h-10 gap-2.5 rounded-lg px-3 text-[15px] capitalize"
              >
                <Icon strokeWidth={1.75} />
                {option}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
