import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { emailSchema, type EmailInput } from "../schemas";
import { SubmitButton } from "./auth-button";
import { AuthHeading } from "./auth-heading";
import { TextField } from "./text-field";

interface EmailFormProps {
  title: string;
  description: string;
  submitLabel: string;
  isPending: boolean;
  onSubmit: (values: EmailInput) => void;
  /** Shown below the button. */
  children: ReactNode;
}

/** A page that only asks for an email address. */
export function EmailForm({
  title,
  description,
  submitLabel,
  isPending,
  onSubmit,
  children,
}: EmailFormProps) {
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => onSubmit(values))}
      className="flex flex-col gap-6"
    >
      <AuthHeading title={title} description={description} />
      <TextField
        label="Email address"
        type="email"
        autoComplete="email"
        error={formState.errors.email?.message}
        {...register("email")}
      />
      <SubmitButton disabled={isPending}>
        {isPending ? "Sending..." : submitLabel}
      </SubmitButton>
      {children}
    </form>
  );
}
