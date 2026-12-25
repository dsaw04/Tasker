import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { GithubIcon } from "@/components/github-icon";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { getOAuthUrl, useLogin } from "../api";
import { AuthHeading } from "../components/auth-heading";
import { GuestLogin } from "../components/guest-login";
import { TextField } from "../components/text-field";
import { loginSchema } from "../schemas";
import { VERIFICATION_STATE } from "../verification-state";

/** The light colours are the providers' own; on dark both are plain outlines. */
const PROVIDER_DARK_CLASSES =
  "dark:border-border-strong dark:bg-transparent dark:text-foreground dark:hover:bg-surface";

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
    <form noValidate onSubmit={onSubmit}>
      <FieldGroup>
        <AuthHeading
          title="Welcome back,"
          description="Enter your details below to log in to your account."
        />
        <TextField
          label="Email"
          autoComplete="username"
          error={formState.errors.username?.message}
          {...register("username")}
        />
        <TextField
          label="Password"
          labelAction={
            <Link
              to="/forgot-password"
              className="text-sm text-secondary underline-offset-4 hover:text-primary hover:underline"
            >
              Forgot Password?
            </Link>
          }
          type="password"
          autoComplete="current-password"
          error={formState.errors.password?.message}
          {...register("password")}
        />
        <Field>
          <Button type="submit" disabled={login.isPending}>
            {login.isPending ? "Logging in..." : "Login"}
            <LogIn data-icon="inline-end" />
          </Button>
        </Field>
        <Field className="grid sm:grid-cols-2">
          <Button
            asChild
            className={cn(
              "bg-gray-200 text-primary hover:bg-gray-300",
              PROVIDER_DARK_CLASSES
            )}
          >
            <a href={getOAuthUrl("google")}>
              <img src="/assets/google-color.svg" alt="" className="size-4" />
              Login with Google
            </a>
          </Button>
          <Button
            asChild
            className={cn("bg-black hover:bg-gray-800", PROVIDER_DARK_CLASSES)}
          >
            <a href={getOAuthUrl("github")}>
              <GithubIcon />
              Login with Github
            </a>
          </Button>
        </Field>
        <p className="text-center text-sm">
          Don't have an account?{" "}
          <Link
            to="/register"
            className="text-secondary underline-offset-4 hover:text-primary hover:underline"
          >
            Register
          </Link>
        </p>
        <GuestLogin />
      </FieldGroup>
    </form>
  );
}
