"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { deletePersonalItem, saveEntryType } from "@/lib/personal/actions";
import { entryTypeInput, type EntryType } from "@/lib/personal/model";
import { ActionForm } from "./action-form";
import { FieldMessage, useFieldError } from "./form-errors";

export function DeleteForm({ id, kind, label = "Excluir", confirm = "Excluir este item?", onSaved }: {
  id: string; kind: "entry" | "category" | "type"; label?: string; confirm?: string; onSaved?: (message: string) => void;
}) {
  const action = onSaved ? async (form: FormData) => {
    const result = await deletePersonalItem(form);
    if (result.ok) onSaved(result.message);
    return result;
  } : deletePersonalItem;
  return <ActionForm action={action} label={label} confirm={confirm}>
    <input type="hidden" name="kind" value={kind} />
    <input type="hidden" name="id" value={id} />
  </ActionForm>;
}

export function EntryTypeForm({ item, onSaved }: {
  item?: EntryType; onSaved: (message: string) => void;
}) {
  const id = "type-" + (item?.id ?? "novo");
  return <ActionForm action={async (form) => {
    const result = await saveEntryType(form);
    if (!result.ok) return result;
    onSaved(result.message);
    return { ...result, message: "" };
  }} label={item ? "Salvar tipo" : "Adicionar tipo"} reset={!item} schema={entryTypeInput}>
    {item && <input type="hidden" name="id" value={item.id} />}
    <EntryTypeFields id={id} item={item} />
  </ActionForm>;
}

function EntryTypeFields({ id, item }: { id: string; item?: EntryType }) {
  const name = useFieldError("name");
  const direction = useFieldError("direction");
  return <>
    <Field data-invalid={name.invalid || undefined}>
      <FieldLabel htmlFor={id}>Nome do tipo</FieldLabel>
      <Input id={id} name="name" defaultValue={item?.name} maxLength={72} required {...name.control} />
      <FieldMessage name="name" />
    </Field>
    <Field data-invalid={direction.invalid || undefined}>
      <FieldLabel htmlFor={id + "-direction"}>Natureza do tipo</FieldLabel>
      <NativeSelect id={id + "-direction"} name="direction" defaultValue={item?.direction ?? ""} required {...direction.control}>
        <NativeSelectOption value="" disabled>Selecione a natureza</NativeSelectOption>
        <NativeSelectOption value="expense">Despesa</NativeSelectOption>
        <NativeSelectOption value="income">Receita</NativeSelectOption>
      </NativeSelect>
      <FieldMessage name="direction" />
    </Field>
  </>;
}
