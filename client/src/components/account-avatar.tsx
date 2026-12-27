import { User } from "lucide-react";
import { cn } from "@/lib/utils";

interface AccountAvatarProps {
  /** Not known while the account is loading, or when that failed. */
  name: string | undefined;
  /** Its size, and that of the letter. */
  className: string;
}

export function AccountAvatar({ name, className }: AccountAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex flex-none items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground",
        className
      )}
    >
      {name ? name.charAt(0).toUpperCase() : <User className="size-1/2" />}
    </span>
  );
}
