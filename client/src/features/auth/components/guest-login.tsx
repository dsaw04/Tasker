import { GuestIcon } from "@/components/guest-icon";
import { useGuestLogin } from "../api";
import { AlternativeButton } from "./auth-button";

export function GuestLogin() {
  const guestLogin = useGuestLogin();

  return (
    <AlternativeButton
      disabled={guestLogin.isPending}
      onClick={() => guestLogin.mutate()}
    >
      <GuestIcon />
      {guestLogin.isPending ? "Starting..." : "Continue as guest"}
    </AlternativeButton>
  );
}
