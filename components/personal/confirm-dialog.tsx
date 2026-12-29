"use client";

import { useState, type ReactNode, type RefObject } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/**
 * Confirmation for an irreversible action. It opens inside the private workspace, so it inherits the chosen theme
 * and accent, and returns focus to the control that asked for it.
 */
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm, returnFocus, destructive = true }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  returnFocus: RefObject<HTMLElement | null>;
}) {
  const [container, setContainer] = useState<HTMLElement>();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <span hidden ref={(node) => {
        const workspace = node?.closest<HTMLElement>(".workspace");
        if (workspace && workspace !== container) setContainer(workspace);
      }} />
      <AlertDialogContent container={container} onCloseAutoFocus={(event) => {
        event.preventDefault();
        returnFocus.current?.focus();
      }}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className="max-h-[45dvh] min-w-0 max-w-full overflow-y-auto whitespace-pre-wrap wrap-anywhere">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-10">Cancelar</AlertDialogCancel>
          <AlertDialogAction variant={destructive ? "destructive" : "default"} className="min-h-10" onClick={onConfirm}>{confirmLabel}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
