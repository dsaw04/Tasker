import { Settings2 } from "lucide-react";
import { NavLink } from "react-router";
import { Button } from "@/components/ui/button";

export function SettingsLink() {
  return (
    <Button
      asChild
      variant="ghost"
      size="icon-xl"
      className="text-muted-foreground aria-[current=page]:bg-muted"
    >
      <NavLink to="/settings" aria-label="Settings">
        <Settings2 strokeWidth={1.75} />
      </NavLink>
    </Button>
  );
}
