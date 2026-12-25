import { REGEXP_ONLY_DIGITS } from "input-otp";
import { useState } from "react";
import { Link } from "react-router";
import { FieldGroup } from "@/components/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { useVerifyEmail } from "../api";
import { AuthCard } from "../components/auth-card";
import { CardSubmitButton } from "../components/card-submit-button";
import { VERIFICATION_STATE } from "../verification-state";

const CODE_LENGTH = 6;

export default function VerifyEmailPage() {
  const [code, setCode] = useState("");
  const verifyEmail = useVerifyEmail();

  return (
    <AuthCard
      title="Verify Your Email"
      description="Enter the 6-digit code sent to your email address. Check your spam folder if you can't find it."
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          // A full input only lets the last digit be replaced, so start over.
          verifyEmail.mutate(code, { onError: () => setCode("") });
        }}
      >
        <FieldGroup>
          <InputOTP
            containerClassName="justify-center"
            autoFocus
            aria-label="Verification code"
            maxLength={CODE_LENGTH}
            pattern={REGEXP_ONLY_DIGITS}
            value={code}
            onChange={setCode}
          >
            <InputOTPGroup>
              {Array.from({ length: CODE_LENGTH }, (_, index) => (
                <InputOTPSlot key={index} index={index} className="bg-white" />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <CardSubmitButton
            disabled={verifyEmail.isPending || code.length < CODE_LENGTH}
          >
            {verifyEmail.isPending ? "Verifying..." : "Verify Email"}
          </CardSubmitButton>
          <p className="text-center text-sm">
            Didn’t receive a code?{" "}
            <Link
              to="/resend-verification"
              state={VERIFICATION_STATE}
              className="text-primary underline-offset-4 hover:underline"
            >
              Resend code
            </Link>
          </p>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
