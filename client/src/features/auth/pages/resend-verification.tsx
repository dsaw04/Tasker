import { useResendVerification } from "../api";
import { AuthCard } from "../components/auth-card";
import { EmailForm } from "../components/email-form";

export default function ResendVerificationPage() {
  const resendVerification = useResendVerification();

  return (
    <AuthCard
      title="Resend Verification Code"
      description="Enter your registered email address, and we'll send you a new verification code."
    >
      <EmailForm
        submitLabel="Send Verification Code"
        isPending={resendVerification.isPending}
        onSubmit={(values) => resendVerification.mutate(values)}
      />
    </AuthCard>
  );
}
