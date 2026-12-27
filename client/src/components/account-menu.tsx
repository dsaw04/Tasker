import { useQuery } from "@tanstack/react-query";
import {
  ChevronsUpDown,
  LogOut,
  RotateCw,
  Settings2,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { AccountAvatar } from "@/components/account-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { accountQuery } from "@/features/settings/api";
import { useCompletions } from "@/features/tasks/completions-context";
import { countTasks } from "@/features/tasks/task-view";
import { cn } from "@/lib/utils";

const ITEM_CLASS =
  "min-h-11 cursor-pointer gap-3 rounded-lg px-3 text-base [&_svg]:text-muted-foreground [&_svg:not([class*='size-'])]:size-4.75";

interface LogoutMessageProps {
  role: "status" | "alert";
  icon: ReactNode;
  title: string;
  description?: string;
}

function LogoutMessage({ role, icon, title, description }: LogoutMessageProps) {
  return (
    <div role={role} className="flex min-h-11 items-center gap-3 px-3 py-0.5">
      {icon}
      <div className="flex flex-col">
        <span className="text-base/5.5">{title}</span>
        {description && (
          <span className="text-sm/5 text-muted-foreground">{description}</span>
        )}
      </div>
    </div>
  );
}

interface AccountMenuProps {
  /** Shows the name next to the initial. */
  hasName?: boolean;
}

/** The settings and logging out, in the same place on every page. */
export function AccountMenu({ hasName = false }: AccountMenuProps) {
  // Never holds up a page: without an account, the menu works the same.
  const { data: account } = useQuery(accountQuery);
  const { logout } = useCompletions();
  const [isOpen, setIsOpen] = useState(false);
  const isInSettings = useLocation().pathname.startsWith("/settings");
  const hasFailed = logout.status === "failed";
  const isLeaving = logout.status === "saving" || logout.status === "leaving";

  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // The header scrolls away in the settings, and the menu would open there.
    if (hasFailed) {
      trigger.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }, [hasFailed]);

  /** Keeps the menu open, as it goes on to show how logging out is going. */
  const stay = (action: () => void) => (event: Event) => {
    event.preventDefault();
    setIsOpen(true);
    action();
  };

  return (
    <DropdownMenu
      // The settings have their own button to log out, which can fail as well.
      open={isOpen || hasFailed}
      onOpenChange={(open) => {
        if (isLeaving) return;
        if (hasFailed) logout.cancel();
        setIsOpen(open);
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          ref={trigger}
          variant="ghost"
          aria-label={account ? `Account, ${account.name}` : "Account"}
          className={cn(
            "focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-ring aria-expanded:bg-track",
            isInSettings && "bg-track",
            hasName
              ? "-ml-1.5 h-12 min-w-0 shrink justify-start gap-2.5 rounded-xl pr-2.5 pl-1.5 text-[15px]"
              : "-mr-1 size-11 rounded-full p-0"
          )}
        >
          <AccountAvatar
            name={account?.name}
            className={cn("text-[15px]", hasName ? "size-9" : "size-8.5")}
          />
          {hasName && (
            <>
              <span className="truncate">{account?.name ?? "Account"}</span>
              <ChevronsUpDown
                className="size-3.75 text-muted-foreground"
                strokeWidth={1.75}
              />
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={hasName ? "top" : "bottom"}
        align={hasName ? "start" : "end"}
        sideOffset={hasName ? 12 : 6}
        collisionPadding={16}
        // Above toasts, which would cover the top of it on phones.
        className="z-1000000000 w-68 rounded-[14px] p-2 shadow-xl duration-140"
      >
        {account && (
          <>
            <DropdownMenuLabel className="flex items-center gap-3 px-3 pt-2 pb-3 font-normal text-foreground">
              <AccountAvatar
                name={account.name}
                className="size-10 text-[17px]"
              />
              <span className="flex min-w-0 flex-col">
                <span className="text-base/5.75 font-semibold wrap-anywhere">
                  {account.name}
                </span>
                {account.email && (
                  <span className="truncate text-sm/5 text-muted-foreground">
                    {account.email}
                  </span>
                )}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="-mx-2 mt-0 mb-2" />
          </>
        )}
        {hasFailed ? (
          <>
            <LogoutMessage
              role="alert"
              icon={
                <TriangleAlert
                  className="size-4.75 flex-none text-destructive"
                  strokeWidth={1.75}
                />
              }
              title="Couldn't save your changes"
              description={`${countTasks(logout.unsavedCount)} would come back as not done.`}
            />
            <DropdownMenuSeparator className="-mx-2 my-2" />
            <DropdownMenuItem
              className={ITEM_CLASS}
              onSelect={stay(logout.retry)}
            >
              <RotateCw strokeWidth={1.75} />
              Try again
            </DropdownMenuItem>
            <DropdownMenuItem
              className={ITEM_CLASS}
              onSelect={stay(logout.leaveAnyway)}
            >
              <LogOut strokeWidth={1.75} />
              Log out anyway
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuItem asChild className={ITEM_CLASS} disabled={isLeaving}>
              <Link
                to="/settings"
                aria-current={isInSettings ? "page" : undefined}
              >
                <Settings2 strokeWidth={1.75} />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="-mx-2 my-2" />
            {isLeaving ? (
              <LogoutMessage
                role="status"
                icon={
                  <Spinner
                    // The message itself says what is going on.
                    role="presentation"
                    aria-label={undefined}
                    className="size-4.75 flex-none text-primary"
                  />
                }
                {...(logout.status === "saving"
                  ? {
                      title: "Saving your changes",
                      description: "Then you'll be logged out.",
                    }
                  : { title: "Logging out" })}
              />
            ) : (
              <DropdownMenuItem
                className={ITEM_CLASS}
                onSelect={stay(logout.start)}
              >
                <LogOut strokeWidth={1.75} />
                Log out
              </DropdownMenuItem>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
