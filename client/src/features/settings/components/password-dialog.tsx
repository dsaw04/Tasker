import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { resetPasswordSchema } from "@/features/auth/schemas";
import { showMockToast } from "../mock-data";
import { SettingsButton } from "./settings-button";

const createPasswordSchema = (hasPassword: boolean) =>
  resetPasswordSchema.and(
    z.object({
      currentPassword: hasPassword
        ? z.string().min(1, "Enter your current password.")
        : z.string(),
    })
  );

interface PasswordFieldProps extends ComponentProps<typeof InputGroupInput> {
  label: string;
  error?: string;
}

function PasswordField({ label, error, ...props }: PasswordFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [isRevealed, setIsRevealed] = useState(false);

  return (
    <Field data-invalid={Boolean(error)} className="gap-1.5">
      <FieldLabel htmlFor={id} className="text-[15px]/6 font-medium">
        {label}
      </FieldLabel>
      <InputGroup className="h-12 rounded-[10px]">
        <InputGroupInput
          id={id}
          type={isRevealed ? "text" : "password"}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="h-full px-3.5 md:text-base"
          {...props}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-sm"
            aria-label={`${isRevealed ? "Hide" : "Show"} ${label.toLowerCase()}`}
            onClick={() => setIsRevealed((revealed) => !revealed)}
          >
            {isRevealed ? <EyeOff /> : <Eye />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <FieldError id={errorId}>{error}</FieldError>
    </Field>
  );
}

interface PasswordFormProps {
  hasPassword: boolean;
  onDone: () => void;
}

function PasswordForm({ hasPassword, onDone }: PasswordFormProps) {
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(createPasswordSchema(hasPassword)),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });
  const { errors } = formState;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(() => {
        onDone();
        showMockToast(hasPassword ? "Password changed" : "Password set");
      })}
      className="grid gap-5.5"
    >
      <FieldGroup>
        {hasPassword && (
          <PasswordField
            label="Current password"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...register("currentPassword")}
          />
        )}
        <PasswordField
          label="New password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
      </FieldGroup>
      <DialogFooter>
        <DialogClose asChild>
          <Button
            type="button"
            variant="outline"
            size="xl"
            className="border-border-strong hover:bg-surface max-sm:h-12"
          >
            Cancel
          </Button>
        </DialogClose>
        <SettingsButton type="submit" className="text-base max-sm:h-13">
          {hasPassword ? "Change password" : "Set password"}
        </SettingsButton>
      </DialogFooter>
    </form>
  );
}

interface PasswordDialogProps {
  /** Google and GitHub users may not have one yet. */
  hasPassword: boolean;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function PasswordDialog({
  hasPassword,
  isOpen,
  onOpenChange,
}: PasswordDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {hasPassword ? "Change password" : "Set a password"}
          </DialogTitle>
          <DialogDescription>
            At least 8 characters, with an uppercase letter, a number and a
            special character.
          </DialogDescription>
        </DialogHeader>
        <PasswordForm
          hasPassword={hasPassword}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
