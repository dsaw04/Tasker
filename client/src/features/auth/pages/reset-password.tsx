import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { FieldGroup } from "@/components/ui/field";
import { useResetPassword } from "../api";
import { SubmitButton } from "../components/auth-button";
import { AuthHeading } from "../components/auth-heading";
import { AuthPrompt } from "../components/auth-link";
import { TextField } from "../components/text-field";
import { resetPasswordSchema } from "../schemas";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const resetPassword = useResetPassword();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(({ password }) => {
    if (!token) {
      toast.error("Invalid or missing reset token.");
      return;
    }
    resetPassword.mutate({ token, password });
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <AuthHeading
        title="Set a new password"
        description="Enter a new password for your account."
      />
      <FieldGroup className="gap-4.5">
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          error={formState.errors.password?.message}
          {...register("password")}
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={formState.errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
      </FieldGroup>
      <SubmitButton disabled={resetPassword.isPending}>
        {resetPassword.isPending ? "Resetting..." : "Reset password"}
      </SubmitButton>
      <AuthPrompt text="Changed your mind?" to="/login">
        Back to log in
      </AuthPrompt>
    </form>
  );
}
