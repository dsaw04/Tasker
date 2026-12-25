import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLogout } from "@/features/auth/api";
import { StreakDisplay } from "@/features/streak/components/streak-display";

export function PageHeader() {
  const logout = useLogout();

  return (
    <header className="flex items-center justify-between">
      <img
        src="/assets/tasker-logo-black.svg"
        alt="Tasker"
        className="size-12"
        draggable="false"
      />
      <div className="flex items-center gap-4">
        <StreakDisplay />
        <Button
          className="bg-red-500 hover:bg-red-600"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          Logout
          <LogOut data-icon="inline-end" />
        </Button>
      </div>
    </header>
  );
}
