import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FieldGroup } from "@/components/ui/field";
import { emailSchema, type EmailInput } from "../schemas";
import { CardSubmitButton } from "./card-submit-button";
import { TextField } from "./text-field";

interface EmailFormProps {
  submitLabel: string;
  isPending: boolean;
  onSubmit: (values: EmailInput) => void;
}

export function EmailForm({
  submitLabel,
  isPending,
  onSubmit,
}: EmailFormProps) {
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  return (
    <form noValidate onSubmit={handleSubmit((values) => onSubmit(values))}>
      <FieldGroup>
        <TextField
          label="Email Address"
          type="email"
          autoComplete="email"
          error={formState.errors.email?.message}
          {...register("email")}
        />
        <CardSubmitButton disabled={isPending}>
          {isPending ? "Sending..." : submitLabel}
        </CardSubmitButton>
      </FieldGroup>
    </form>
  );
}
