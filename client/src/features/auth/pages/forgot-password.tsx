import { useForgotPassword } from "../api";
import { AuthPrompt } from "../components/auth-link";
import { EmailForm } from "../components/email-form";

export default function ForgotPasswordPage() {
  const forgotPassword = useForgotPassword();

  return (
    <EmailForm
      title="Forgot your password?"
      description="Enter your registered email address and we'll send you a link to reset it."
      submitLabel="Send reset link"
      isPending={forgotPassword.isPending}
      onSubmit={(values) => forgotPassword.mutate(values)}
    >
      <AuthPrompt text="Remembered it?" to="/login">
        Back to log in
      </AuthPrompt>
    </EmailForm>
  );
}
