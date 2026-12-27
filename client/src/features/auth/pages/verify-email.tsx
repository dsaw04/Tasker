import { REGEXP_ONLY_DIGITS } from "input-otp";
import { useState } from "react";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { useVerifyEmail } from "../api";
import { SubmitButton } from "../components/auth-button";
import { AuthHeading } from "../components/auth-heading";
import { AuthPrompt } from "../components/auth-link";
import { VERIFICATION_STATE } from "../verification-state";

const CODE_LENGTH = 6;

export default function VerifyEmailPage() {
  const [code, setCode] = useState("");
  const verifyEmail = useVerifyEmail();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        // A full input only lets the last digit be replaced, so start over.
        verifyEmail.mutate(code, { onError: () => setCode("") });
      }}
      className="flex flex-col gap-6"
    >
      <AuthHeading
        title="Verify your email"
        description="Enter the 6-digit code sent to your email address. Check your spam folder if you can't find it."
      />
      <InputOTP
        autoFocus
        aria-label="Verification code"
        maxLength={CODE_LENGTH}
        pattern={REGEXP_ONLY_DIGITS}
        value={code}
        onChange={setCode}
      >
        <InputOTPGroup className="grid w-full grid-cols-6 gap-2 md:gap-2.5">
          {Array.from({ length: CODE_LENGTH }, (_, index) => (
            <InputOTPSlot
              key={index}
              index={index}
              className="h-15 w-full rounded-[10px] border text-2xl font-semibold first:rounded-l-[10px] last:rounded-r-[10px] data-[active=true]:ring-4 data-[active=true]:ring-primary/20 data-[active=true]:inset-ring-1 data-[active=true]:inset-ring-primary"
            />
          ))}
        </InputOTPGroup>
      </InputOTP>
      <SubmitButton
        disabled={verifyEmail.isPending || code.length < CODE_LENGTH}
      >
        {verifyEmail.isPending ? "Verifying..." : "Verify email"}
      </SubmitButton>
      <AuthPrompt
        text="Didn't receive a code?"
        to="/resend-verification"
        state={VERIFICATION_STATE}
      >
        Resend code
      </AuthPrompt>
    </form>
  );
}
