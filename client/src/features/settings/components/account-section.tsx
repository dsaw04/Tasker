import { useState } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useLogout } from "@/features/auth/api";
import { useAccount, useDeleteAccount } from "../api";
import { PasswordDialog } from "./password-dialog";
import { SettingsButton } from "./settings-button";
import { SettingsDialog } from "./settings-dialog";
import { SettingRow, SettingsSection } from "./settings-section";

const PROVIDER_LABELS = { google: "Google", github: "GitHub" };

function DeleteAccountSetting() {
  const { name, email } = useAccount();
  const deleteAccount = useDeleteAccount();
  const confirmation = email ?? name;
  const [isOpen, setIsOpen] = useState(false);
  const [typed, setTyped] = useState("");

  return (
    <SettingRow
      label={<span className="text-destructive">Delete account</span>}
      description="Permanently deletes your account and tasks."
    >
      <SettingsButton
        tone="danger"
        disabled={deleteAccount.isPending}
        onClick={() => {
          setTyped("");
          setIsOpen(true);
        }}
      >
        Delete account
      </SettingsButton>
      <SettingsDialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title="Delete your account?"
        description="Your account and all your tasks will be permanently deleted. You can't undo this."
        confirmLabel="Delete account"
        isDestructive
        isConfirmDisabled={
          typed.trim().toLowerCase() !== confirmation.trim().toLowerCase()
        }
        onConfirm={() => deleteAccount.mutate()}
      >
        <Field className="gap-1.5">
          <FieldLabel
            htmlFor="delete-account-confirmation"
            className="text-[15px]/5.5 font-medium wrap-anywhere"
          >
            Type {confirmation} to confirm
          </FieldLabel>
          <Input
            id="delete-account-confirmation"
            type={email ? "email" : "text"}
            autoComplete="off"
            className="h-12 rounded-[10px] px-3.5 md:text-base"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </Field>
      </SettingsDialog>
    </SettingRow>
  );
}

function PasswordSetting() {
  const { hasPassword, providers } = useAccount();
  const providerLabel = providers
    .map((provider) => PROVIDER_LABELS[provider])
    .join(" and ");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  return (
    <SettingRow
      label="Password"
      description={
        hasPassword || !providerLabel
          ? undefined
          : `You log in with ${providerLabel}.`
      }
    >
      <SettingsButton
        tone="outline"
        onClick={() => setIsChangingPassword(true)}
      >
        {hasPassword ? "Change password" : "Set a password"}
      </SettingsButton>
      <PasswordDialog
        hasPassword={hasPassword}
        isOpen={isChangingPassword}
        onOpenChange={setIsChangingPassword}
      />
    </SettingRow>
  );
}

export function AccountSection() {
  const { role } = useAccount();
  const logout = useLogout();

  return (
    <SettingsSection id="account">
      {role !== "guest" && <PasswordSetting />}
      <SettingRow label="Log out">
        <SettingsButton
          tone="outline"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          Log out
        </SettingsButton>
      </SettingRow>
      <DeleteAccountSetting />
    </SettingsSection>
  );
}
