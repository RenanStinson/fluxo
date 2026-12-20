"use client";

import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

type Message = { ok: boolean; message: string };

export function ActionForm({ action, children, label, reset, confirm, disabled }: {
  action: (form: FormData) => Promise<Message>;
  children?: ReactNode;
  label: string;
  reset?: boolean;
  confirm?: string;
  disabled?: boolean;
}) {
  const [message, setMessage] = useState<Message>();
  const [pending, startTransition] = useTransition();
  const inFlight = useRef(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || pending || inFlight.current || confirm && !window.confirm(confirm)) return;
    const form = event.currentTarget;
    const values = new FormData(form);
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

  return (
    <form onSubmit={submit} className="space-y-2" aria-busy={pending}>
      <fieldset disabled={pending} className="min-w-0 space-y-3">
        {children}
        <Button type="submit" variant={confirm ? "destructive" : "default"} size="sm" disabled={disabled}>
          {pending ? "Aguarde…" : label}
        </Button>
      </fieldset>
      <p aria-live="polite" className={message?.ok === false ? "text-sm font-semibold text-destructive" : "text-sm"}>
        {message?.message}
      </p>
    </form>
  );
}
