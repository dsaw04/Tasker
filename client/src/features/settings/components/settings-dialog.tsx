import type { ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SettingsButton } from "./settings-button";

interface SettingsDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  isDestructive?: boolean;
  isConfirmDisabled?: boolean;
  onConfirm: () => void;
  /** Shown between the description and the buttons. */
  children?: ReactNode;
}

export function SettingsDialog({
  isOpen,
  onOpenChange,
  title,
  description,
  confirmLabel,
  isDestructive,
  isConfirmDisabled,
  onConfirm,
  children,
}: SettingsDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent
        {...(!description && { "aria-describedby": undefined })}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription>{description}</AlertDialogDescription>
          )}
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel
            size="xl"
            className="border-border-strong hover:bg-surface max-sm:h-12"
          >
            Cancel
          </AlertDialogCancel>
          <SettingsButton
            tone={isDestructive ? "destructive" : "primary"}
            className="text-base max-sm:h-13"
            disabled={isConfirmDisabled}
            onClick={() => {
              onOpenChange(false);
              onConfirm();
            }}
          >
            {confirmLabel}
          </SettingsButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
