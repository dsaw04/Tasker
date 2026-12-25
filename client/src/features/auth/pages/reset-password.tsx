import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { FieldGroup } from "@/components/ui/field";
import { useResetPassword } from "../api";
import { AuthCard } from "../components/auth-card";
import { CardSubmitButton } from "../components/card-submit-button";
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
    <AuthCard
      title="Reset Password"
      description="Enter your new password to reset your account password."
    >
      <form noValidate onSubmit={onSubmit}>
        <FieldGroup>
          <TextField
            label="New Password"
            type="password"
            autoComplete="new-password"
            error={formState.errors.password?.message}
            {...register("password")}
          />
          <TextField
            label="Confirm Password"
            type="password"
            autoComplete="new-password"
            error={formState.errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
          <CardSubmitButton disabled={resetPassword.isPending}>
            {resetPassword.isPending ? "Resetting..." : "Reset Password"}
          </CardSubmitButton>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
