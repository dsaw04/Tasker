import { useState } from "react";
import { useSearchParams } from "react-router";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useLogout } from "@/features/auth/api";
import { getMockHasPassword, MOCK_USER, showMockToast } from "../mock-data";
import { SHOWS_PREVIEWS } from "../previews";
import { PasswordDialog } from "./password-dialog";
import { SettingsButton } from "./settings-button";
import { SettingsDialog } from "./settings-dialog";
import { SettingRow, SettingsSection } from "./settings-section";

function DeleteAccountSetting() {
  const [isOpen, setIsOpen] = useState(false);
  const [typedEmail, setTypedEmail] = useState("");

  return (
    <SettingRow
      label={<span className="text-destructive">Delete account</span>}
      description="Permanently deletes your account and tasks."
    >
      <SettingsButton
        tone="danger"
        onClick={() => {
          setTypedEmail("");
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
        isConfirmDisabled={typedEmail.trim().toLowerCase() !== MOCK_USER.email}
        onConfirm={() => showMockToast("Account deleted")}
      >
        <Field className="gap-1.5">
          <FieldLabel
            htmlFor="delete-account-email"
            className="text-[15px]/5.5 font-medium"
          >
            Type {MOCK_USER.email} to confirm
          </FieldLabel>
          <Input
            id="delete-account-email"
            type="email"
            autoComplete="off"
            className="h-12 rounded-[10px] px-3.5 md:text-base"
            value={typedEmail}
            onChange={(event) => setTypedEmail(event.target.value)}
          />
        </Field>
      </SettingsDialog>
    </SettingRow>
  );
}

function PasswordSetting() {
  const [params] = useSearchParams();
  const hasPassword = getMockHasPassword(params);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  return (
    <SettingRow
      label="Password"
      description={hasPassword ? undefined : "You log in with Google."}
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
  const logout = useLogout();

  return (
    <SettingsSection id="account">
      {SHOWS_PREVIEWS && <PasswordSetting />}
      <SettingRow label="Log out">
        <SettingsButton
          tone="outline"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          Log out
        </SettingsButton>
      </SettingRow>
      {SHOWS_PREVIEWS && <DeleteAccountSetting />}
    </SettingsSection>
  );
}
