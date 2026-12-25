import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FieldGroup } from "@/components/ui/field";
import { useRegister } from "../api";
import { SubmitButton } from "../components/auth-button";
import { AuthHeading } from "../components/auth-heading";
import { AuthPrompt } from "../components/auth-link";
import { GuestLogin } from "../components/guest-login";
import { OrDivider } from "../components/or-divider";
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
      className="flex flex-col gap-6"
    >
      <AuthHeading
        title="Create your account"
        description="Enter your details to get started."
      />
      <FieldGroup className="gap-4.5">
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
      </FieldGroup>
      <SubmitButton disabled={registerUser.isPending}>
        {registerUser.isPending ? "Registering..." : "Register"}
      </SubmitButton>
      <OrDivider />
      <GuestLogin />
      <AuthPrompt text="Already have an account?" to="/login">
        Log in
      </AuthPrompt>
    </form>
  );
}
