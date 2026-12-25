import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { useRegister } from "../api";
import { AuthHeading } from "../components/auth-heading";
import { GuestLogin } from "../components/guest-login";
import { TextField } from "../components/text-field";
import { registerSchema } from "../schemas";

export default function RegisterPage() {
  const registerUser = useRegister();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", email: "", password: "" },
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => registerUser.mutate(values))}
    >
      <FieldGroup>
        <AuthHeading
          title="Start your journey,"
          description="Enter your details below to create your account."
        />
        <TextField
          label="Username"
          autoComplete="nickname"
          error={formState.errors.username?.message}
          {...register("username")}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          error={formState.errors.email?.message}
          {...register("email")}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          error={formState.errors.password?.message}
          {...register("password")}
        />
        <Field>
          <Button type="submit" disabled={registerUser.isPending}>
            {registerUser.isPending ? "Registering..." : "Register"}
            <UserPlus data-icon="inline-end" />
          </Button>
        </Field>
        <p className="text-center text-sm">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-secondary underline-offset-4 hover:text-primary hover:underline"
          >
            Login
          </Link>
        </p>
        <GuestLogin />
      </FieldGroup>
    </form>
  );
}
