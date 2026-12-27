import { zodResolver } from "@hookform/resolvers/zod";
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
import { FieldGroup } from "@/components/ui/field";
import { TextField } from "@/features/auth/components/text-field";
import { resetPasswordSchema } from "@/features/auth/schemas";
import { useChangePassword } from "../api";
import { SettingsButton } from "./settings-button";

const createPasswordSchema = (hasPassword: boolean) =>
  resetPasswordSchema.and(
    z.object({
      currentPassword: hasPassword
        ? z.string().min(1, "Enter your current password.")
        : z.string(),
    })
  );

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
  const changePassword = useChangePassword();

  return (
    <form
      noValidate
      onSubmit={handleSubmit(({ currentPassword, password }) =>
        changePassword.mutate(
          { password, ...(hasPassword && { currentPassword }) },
          { onSuccess: onDone }
        )
      )}
      className="grid gap-5.5"
    >
      <FieldGroup>
        {hasPassword && (
          <TextField
            type="password"
            label="Current password"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...register("currentPassword")}
          />
        )}
        <TextField
          type="password"
          label="New password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <TextField
          type="password"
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
        <SettingsButton
          type="submit"
          className="text-base max-sm:h-13"
          disabled={changePassword.isPending}
        >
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
