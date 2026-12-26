import { useResendVerification } from "../api";
import { AuthPrompt } from "../components/auth-link";
import { EmailForm } from "../components/email-form";
import { VERIFICATION_STATE } from "../verification-state";

export default function ResendVerificationPage() {
  const resendVerification = useResendVerification();

  return (
    <EmailForm
      title="Get a new code"
      description="Enter your registered email address and we'll send you a new verification code."
      submitLabel="Send code"
      isPending={resendVerification.isPending}
      onSubmit={(values) => resendVerification.mutate(values)}
    >
      <AuthPrompt
        text="Already have a code?"
        to="/verify"
        state={VERIFICATION_STATE}
      >
        Enter it
      </AuthPrompt>
    </EmailForm>
  );
}
