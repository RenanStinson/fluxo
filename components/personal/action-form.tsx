"use client";

import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "./confirm-dialog";

type Message = { ok: boolean; message: string };

export function ActionForm({ action, children, label, reset, confirm, disabled, wide }: {
  action: (form: FormData) => Promise<Message>;
  children?: ReactNode;
  label: string;
  reset?: boolean;
  confirm?: string;
  disabled?: boolean;
  /** Full-width, tall submit button at the end of a screen-sized form. */
  wide?: boolean;
}) {
  const [message, setMessage] = useState<Message>();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState<{ form: HTMLFormElement; values: FormData }>();
  const inFlight = useRef(false);
  const submitButton = useRef<HTMLButtonElement>(null);

  function run(form: HTMLFormElement, values: FormData) {
    inFlight.current = true;
    setMessage(undefined);
    startTransition(async () => {
      try {
        const result = await action(values);
        if (result.ok && reset) form.reset();
        setMessage(result);
      } finally {
        inFlight.current = false;
      }
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || pending || inFlight.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    if (confirm) setConfirming({ form, values });
    else run(form, values);
  }

  return (
    <form onSubmit={submit} className="space-y-2" aria-busy={pending}>
      <fieldset disabled={pending} className="min-w-0 space-y-3">
        {children}
        <Button ref={submitButton} type="submit" variant={confirm ? "destructive" : "default"} size={wide ? "lg" : "sm"}
          disabled={disabled} className={wide ? "mt-2 h-14 w-full text-base" : undefined}>
          {pending ? "Aguarde…" : label}
        </Button>
      </fieldset>
      {confirm && <ConfirmDialog open={Boolean(confirming)} onOpenChange={(open) => { if (!open) setConfirming(undefined); }}
        title={label} description={confirm} confirmLabel={label} returnFocus={submitButton}
        onConfirm={() => {
          if (confirming) run(confirming.form, confirming.values);
          setConfirming(undefined);
        }} />}
      <div aria-live="polite">
        {message?.message && <Alert role="presentation" variant={message.ok ? "default" : "destructive"}>
          <AlertDescription>{message.message}</AlertDescription>
        </Alert>}
      </div>
    </form>
  );
}
