import { useForgotPassword } from "../api";
import { AuthCard } from "../components/auth-card";
import { EmailForm } from "../components/email-form";

export default function ForgotPasswordPage() {
  const forgotPassword = useForgotPassword();

  return (
    <AuthCard
      title="Forgot Password"
      description="Enter your registered email address, and we'll send you a link to reset your password."
    >
      <EmailForm
        submitLabel="Send Reset Link"
        isPending={forgotPassword.isPending}
        onSubmit={(values) => forgotPassword.mutate(values)}
      />
    </AuthCard>
  );
}
