import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { deletePersonalItem, saveEntryType } from "@/lib/personal/actions";
import type { EntryType } from "@/lib/personal/model";
import { ActionForm } from "./action-form";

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
  }} label={item ? "Salvar tipo" : "Adicionar tipo"} reset={!item}>
    {item && <input type="hidden" name="id" value={item.id} />}
    <div className="space-y-1.5">
      <Label htmlFor={id}>Nome do tipo</Label>
      <Input id={id} name="name" defaultValue={item?.name} maxLength={72} required />
    </div>
    <div className="space-y-1.5">
      <Label htmlFor={id + "-direction"}>Natureza do tipo</Label>
      <NativeSelect id={id + "-direction"} name="direction" defaultValue={item?.direction ?? ""} required>
        <NativeSelectOption value="" disabled>Selecione a natureza</NativeSelectOption>
        <NativeSelectOption value="expense">Despesa</NativeSelectOption>
        <NativeSelectOption value="income">Receita</NativeSelectOption>
      </NativeSelect>
    </div>
  </ActionForm>;
}
