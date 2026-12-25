import type { UseMutationResult } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
  trigger: ReactNode;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  pendingLabel: string;
  confirmClassName?: string;
  mutation: UseMutationResult<unknown, Error, void>;
}

/** Runs `mutation` once confirmed, and stays open until it has succeeded. */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  pendingLabel,
  confirmClassName,
  mutation,
}: ConfirmDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            size="xl"
            className="border-border-strong hover:bg-surface max-sm:h-12"
          >
            Cancel
          </AlertDialogCancel>
          <Button
            size="xl"
            className={cn("max-sm:h-13", confirmClassName)}
            disabled={mutation.isPending}
            onClick={() =>
              mutation.mutate(undefined, { onSuccess: () => setIsOpen(false) })
            }
          >
            {mutation.isPending ? pendingLabel : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
