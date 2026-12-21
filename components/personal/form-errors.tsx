"use client";

import { createContext, useContext, type ReactNode } from "react";
import { Field, FieldError, FieldLabel, FieldTitle } from "@/components/ui/field";
import type { FieldErrors } from "@/lib/forms";

type FormErrors = { formId: string; errors: FieldErrors };

const FormErrorsContext = createContext<FormErrors>({ formId: "", errors: {} });

export const FormErrorsProvider = FormErrorsContext.Provider;

type FieldOptions = {
  /** Erro já conhecido pelo campo antes do envio (validação ao sair do campo, por exemplo). */
  local?: string;
  /** Id de uma descrição que o controle continua referenciando. */
  description?: string;
};

/**
 * Estado de validação de um campo do formulário atual (ActionForm). `control` vai no input ou select:
 * marca o campo como inválido e o associa à mensagem exibida por `FieldMessage`.
 */
export function useFieldError(name: string, { local, description }: FieldOptions = {}) {
  const { formId, errors } = useContext(FormErrorsContext);
  const messages = local ? [local] : errors[name];
  const invalid = Boolean(messages?.length);
  const errorId = `${formId}-${name}-erro`;
  const describedBy = [invalid && errorId, description].filter(Boolean).join(" ") || undefined;
  return {
    invalid,
    errorId,
    messages,
    control: { "aria-invalid": invalid || undefined, "aria-describedby": describedBy },
  };
}

type Control = ReturnType<typeof useFieldError>["control"];

/**
 * Campo do shadcn (`Field`) ligado à validação: rótulo, controle (render prop) e mensagem do Zod.
 * Sem `htmlFor`, o rótulo vira um texto com `labelId`, para grupos como RadioGroup (aria-labelledby).
 */
export function ValidatedField({ name, label, htmlFor, labelId, local, description, className, children }: {
  name: string;
  label: ReactNode;
  htmlFor?: string;
  labelId?: string;
  local?: string;
  description?: string;
  className?: string;
  children: (control: Control) => ReactNode;
}) {
  const field = useFieldError(name, { local, description });
  return <Field data-invalid={field.invalid || undefined} className={className}>
    {htmlFor ? <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
      : <FieldTitle id={labelId}>{label}</FieldTitle>}
    {children(field.control)}
    <FieldMessage name={name} local={local} />
  </Field>;
}

/** Mensagem do campo `name`, com o id que o controle referencia. */
export function FieldMessage({ name, local }: { name: string; local?: string }) {
  const { invalid, errorId, messages } = useFieldError(name, { local });
  if (!invalid || !messages) return null;
  return <FieldError id={errorId} errors={messages.map((message) => ({ message }))} />;
}
