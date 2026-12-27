import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface LogoutButtonProps {
  isPending: boolean;
  onLogout: () => void;
}

export function LogoutButton({ isPending, onLogout }: LogoutButtonProps) {
  return (
    <Button
      variant="ghost"
      size="xl"
      className="-mr-3 px-3 text-[15px] text-muted-foreground max-md:w-11"
      disabled={isPending}
      onClick={onLogout}
    >
      {/* Icon only on phones; the label stays for screen readers. */}
      <span className="max-md:sr-only">Log out</span>
      <LogOut className="size-4.5" strokeWidth={1.75} />
    </Button>
  );
}
