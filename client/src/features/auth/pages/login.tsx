import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { GithubIcon } from "@/components/github-icon";
import { FieldGroup } from "@/components/ui/field";
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
import { getOAuthUrl, useLogin } from "../api";
import { AlternativeButton, SubmitButton } from "../components/auth-button";
import { AuthHeading } from "../components/auth-heading";
import { AuthLink, AuthPrompt } from "../components/auth-link";
import { GuestLogin } from "../components/guest-login";
import { OrDivider } from "../components/or-divider";
import { TextField } from "../components/text-field";
import { loginSchema } from "../schemas";
import { VERIFICATION_STATE } from "../verification-state";

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useLogin();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, {
      onError: (error) => {
        if (getErrorStatus(error) === 403) {
          toast.error("Please verify your account.", {
            action: {
              label: "Verify now",
              onClick: () => navigate("/verify", { state: VERIFICATION_STATE }),
            },
          });
        } else {
          toast.error(getErrorMessage(error));
        }
      },
    })
  );

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <AuthHeading
        title="Welcome back"
        description="Enter your details to log in to your account."
      />
      <FieldGroup className="gap-4.5">
        <TextField
          label="Email"
          autoComplete="username"
          error={formState.errors.username?.message}
          {...register("username")}
        />
        <TextField
          label="Password"
          labelAction={
            <AuthLink to="/forgot-password">Forgot password?</AuthLink>
          }
          type="password"
          autoComplete="current-password"
          error={formState.errors.password?.message}
          {...register("password")}
        />
      </FieldGroup>
      <SubmitButton disabled={login.isPending}>
        {login.isPending ? "Logging in..." : "Log in"}
      </SubmitButton>
      <OrDivider />
      <div className="grid grid-cols-2 gap-2.5">
        <AlternativeButton asChild>
          <a href={getOAuthUrl("google")} aria-label="Log in with Google">
            <img src="/assets/google-color.svg" alt="" className="size-5" />
            Google
          </a>
        </AlternativeButton>
        <AlternativeButton asChild>
          <a href={getOAuthUrl("github")} aria-label="Log in with GitHub">
            <GithubIcon />
            GitHub
          </a>
        </AlternativeButton>
        <div className="col-span-2">
          <GuestLogin />
        </div>
      </div>
      <AuthPrompt text="Don't have an account?" to="/register">
        Register
      </AuthPrompt>
    </form>
  );
}
