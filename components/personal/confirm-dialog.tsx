"use client";

import { useState, type RefObject } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/**
 * Confirmation for an irreversible action. It opens inside the private workspace, so it inherits the chosen theme
 * and accent, and returns focus to the control that asked for it.
 */
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm, returnFocus }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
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
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-10">Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" className="min-h-10" onClick={onConfirm}>{confirmLabel}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
