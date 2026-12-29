"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import type { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { formInput, validateForm, type FieldErrors, type FormResult } from "@/lib/forms";
import { ConfirmDialog } from "./confirm-dialog";
import { FormErrorsProvider } from "./form-errors";

export function ActionForm({ action, secondary, children, label, reset, confirm, disabled, wide, schema }: {
  action: (form: FormData) => Promise<FormResult>;
  secondary?: { label: string; schema: z.ZodType; action: (form: FormData) => Promise<FormResult> };
  children?: ReactNode;
  label: string;
  reset?: boolean;
  confirm?: string | { previewField: string; submitLabel: string };
  disabled?: boolean;
  /** Full-width, tall submit button at the end of a screen-sized form. */
  wide?: boolean;
  /**
   * Zod schema the server action also applies. With it, the form validates before sending,
   * marks each invalid field with its message and moves focus to the first one.
   */
  schema?: z.ZodType;
}) {
  const formId = useId();
  const [message, setMessage] = useState<FormResult>();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState<{ form: HTMLFormElement; values: FormData }>();
  const inFlight = useRef(false);
  const focusInvalid = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const alternateButton = useRef<HTMLButtonElement>(null);
  const submitButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!focusInvalid.current) return;
    focusInvalid.current = false;
    formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [fieldErrors]);

  function showErrors(errors: FieldErrors | undefined) {
    const next = errors ?? {};
    focusInvalid.current = Object.keys(next).length > 0;
    setFieldErrors(next);
  }

  function run(form: HTMLFormElement, values: FormData, alternate = false) {
    inFlight.current = true;
    setMessage(undefined);
    startTransition(async () => {
      try {
        const result = alternate && secondary ? await secondary.action(values) : await action(values);
        if (result.ok && reset && !alternate) form.reset();
        showErrors(result.fieldErrors);
        setMessage(result);
      } finally {
        inFlight.current = false;
      }
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const alternate = secondary && (event.nativeEvent as SubmitEvent).submitter === alternateButton.current;
    if ((!alternate && disabled) || pending || inFlight.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const validator = alternate ? secondary.schema : schema;
    if (validator) {
      const checked = validateForm(validator, formInput(values));
      if (!checked.success) {
        showErrors(checked.fieldErrors);
        setMessage({ ok: false, message: checked.message });
        return;
      }
      if (confirm && typeof confirm !== "string") {
        const preview = (checked.data as Record<string, unknown>)[confirm.previewField];
        if (typeof preview === "string") values.set(confirm.previewField, preview);
      }
    }
    showErrors(undefined);
    if (alternate) run(form, values, true);
    else if (confirm) setConfirming({ form, values });
    else run(form, values);
  }

  /** Editing a field clears its message; the others stay until the next submit. */
  function clearFieldError(event: FormEvent<HTMLFormElement>) {
    // Controls that feed a hidden input name the field they belong to with data-field.
    const target = event.target as HTMLInputElement;
    const name = target.name || target.dataset.field;
    if (!name || !fieldErrors[name]) return;
    setFieldErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => field !== name)));
  }

  return (
    <form ref={formRef} onSubmit={submit} onChange={clearFieldError} noValidate={Boolean(schema)}
      className="flex flex-col gap-2" aria-busy={pending}>
      <FormErrorsProvider value={{ formId, errors: fieldErrors }}>
        <fieldset disabled={pending} className="min-w-0">
          {/* Label and control closer together than one field to the next, so each pair reads as a unit. */}
          <FieldGroup className="gap-4 [&_[data-slot=field]]:gap-2">
            {children}
            <Button ref={submitButton} type="submit" variant={typeof confirm === "string" ? "destructive" : "default"} size={wide ? "lg" : "sm"}
              disabled={disabled} className={wide ? "mt-2 h-14 w-full text-base" : "self-start"}>
              {pending ? "Aguarde…" : label}
            </Button>
            {secondary && <Button ref={alternateButton} type="submit" variant="outline" className="min-h-11 w-full">
              {secondary.label}
            </Button>}
          </FieldGroup>
        </fieldset>
      </FormErrorsProvider>
      {confirm && <ConfirmDialog open={Boolean(confirming)} onOpenChange={(open) => { if (!open) setConfirming(undefined); }}
        title={label} description={typeof confirm === "string" ? confirm : String(confirming?.values.get(confirm.previewField) ?? "")}
        confirmLabel={typeof confirm === "string" ? label : confirm.submitLabel}
        destructive={typeof confirm === "string"} returnFocus={submitButton}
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
