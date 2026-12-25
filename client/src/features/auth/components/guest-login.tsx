import { User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldSeparator } from "@/components/ui/field";
import { useGuestLogin } from "../api";

/** "or" divider followed by the guest button, at the end of the login and register forms. */
export function GuestLogin() {
  const guestLogin = useGuestLogin();

  return (
    <>
      <FieldSeparator>or</FieldSeparator>
      <Field>
        <Button
          type="button"
          variant="secondary"
          className="hover:bg-primary"
          disabled={guestLogin.isPending}
          onClick={() => guestLogin.mutate()}
        >
          {guestLogin.isPending ? "Starting..." : "Continue as Guest"}
          <User data-icon="inline-end" />
        </Button>
      </Field>
    </>
  );
}
