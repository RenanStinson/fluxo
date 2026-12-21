import { z } from "zod";

/** Mensagens do Zod por nome de campo do formulário. */
export type FieldErrors = Partial<Record<string, string[]>>;

/** Resposta das Server Actions de formulário: o aviso geral e, quando houver, os erros de cada campo. */
export type FormResult = { ok: boolean; message: string; fieldErrors?: FieldErrors };

export const reviewFieldsMessage = "Confira os campos destacados.";

/** Valores de texto do formulário, como o Zod espera; arquivos ficam com a action que os trata. */
export function formInput(form: FormData) {
  const values: Record<string, string> = {};
  for (const [key, value] of form) {
    if (typeof value === "string" && !(key in values)) values[key] = value;
  }
  return values;
}

/** Valida com o esquema e devolve os dados ou os erros por campo; usada no navegador e no servidor. */
export function validateForm<Schema extends z.ZodType>(schema: Schema, input: unknown) {
  const result = schema.safeParse(input);
  if (result.success) return { success: true as const, data: result.data as z.output<Schema> };
  const { formErrors, fieldErrors } = z.flattenError(result.error);
  return {
    success: false as const,
    fieldErrors: fieldErrors as FieldErrors,
    message: formErrors[0] ?? reviewFieldsMessage,
  };
}
