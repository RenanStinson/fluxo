"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { amountMessage, categorySupports, entryAmount, type Category, type Entry, type EntryType } from "@/lib/personal/model";
import type { installmentPlan } from "@/lib/personal/period";
import { ValidatedField } from "./form-errors";

const decimal = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatEntryAmount(cents: number) {
  return decimal.format(cents / 100);
}

export function EntryFields({ prefix, entry, description, onDescriptionChange, suggestion, direction, categories, types, amount, onAmountChange, type, onTypeChange,
  category, onCategoryChange, total, hero }: {
  prefix: string;
  description?: string;
  onDescriptionChange?: (value: string) => void;
  suggestion?: React.ReactNode;
  entry?: Pick<Entry, "description" | "category_id" | "entry_type_id">;
  direction: Entry["direction"];
  categories: Category[];
  types: EntryType[];
  amount: string;
  onAmountChange: (value: string) => void;
  type: string;
  onTypeChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  total?: boolean;
  /** Highlight the amount on the new-entry screen. */
  hero?: boolean;
}) {
  // Checked with the same Zod schema when the field loses focus, before the form is sent.
  const [amountError, setAmountError] = useState("");
  const availableTypes = types.filter((item) => item.direction === direction
    && (item.active || item.id === type && item.id === entry?.entry_type_id));
  const availableCategories = categories.filter((item) => categorySupports(item, direction)
    && (item.active || item.id === category && item.id === entry?.category_id));
  const amountLabel = total ? "Valor total da compra (R$)" : "Valor (R$)";

  const amountField = <ValidatedField name="amount" htmlFor={prefix + "-amount"} local={amountError || undefined}
    label={<span className={hero ? "text-muted-foreground" : undefined}>{amountLabel}</span>}>
    {(control) => {
      const input = <Input id={prefix + "-amount"} name="amount" inputMode="decimal" enterKeyHint="next" autoComplete="off"
        placeholder="0,00" value={amount} maxLength={18} required {...control}
        className={hero ? "h-16 min-w-0 border-0 bg-transparent! px-0 text-4xl font-medium tracking-tight shadow-none focus-visible:ring-0" : undefined}
        onChange={(event) => {
          onAmountChange(event.target.value);
          setAmountError("");
        }}
        onBlur={(event) => {
          if (!event.currentTarget.value) return;
          const parsed = entryAmount.safeParse(event.currentTarget.value);
          setAmountError(parsed.success ? "" : parsed.error.issues[0]?.message ?? amountMessage);
          if (parsed.success) onAmountChange(formatEntryAmount(parsed.data));
        }} />;
      return hero ? <div className="flex items-center gap-2">
        <span aria-hidden="true" className="text-2xl text-muted-foreground">R$</span>
        {input}
      </div> : input;
    }}
  </ValidatedField>;

  const categoryField = <ValidatedField name="category_id" htmlFor={prefix + "-category"}
    label={<span className={hero ? "text-muted-foreground" : undefined}>Categoria</span>}>
    {(control) => <NativeSelect id={prefix + "-category"} name="category_id" {...control}
      className={hero ? "h-12 w-full rounded-xl" : undefined}
      value={availableCategories.some((item) => item.id === category) ? category : ""}
      onChange={(event) => onCategoryChange(event.target.value)}>
      <NativeSelectOption value="">Sem categoria</NativeSelectOption>
      {availableCategories.map((item) => <NativeSelectOption key={item.id} value={item.id}>
        {item.name}{item.active ? "" : " (desativada)"}
      </NativeSelectOption>)}
    </NativeSelect>}
  </ValidatedField>;

  return <>
    {hero ? <div className="entry-amount flex flex-col gap-3 rounded-3xl border bg-card p-4 shadow-sm has-[input:focus-visible]:ring-[3px]
      has-[input:focus-visible]:ring-ring/50 [&_[data-slot=native-select-wrapper]]:w-full">
      {amountField}
    </div> : amountField}
    <ValidatedField name="description" htmlFor={prefix + "-description"} label="Descrição">
      {(control) => <Input id={prefix + "-description"} name="description" defaultValue={entry?.description ?? description} maxLength={120}
        onChange={event => onDescriptionChange?.(event.target.value)}
        required className={hero ? "h-12 rounded-xl" : undefined} {...control} />}
    </ValidatedField>
    {suggestion}
    <ValidatedField name="entry_type_id" htmlFor={prefix + "-type"} label="Tipo">
      {(control) => <NativeSelect id={prefix + "-type"} name="entry_type_id" {...control}
        value={availableTypes.some((item) => item.id === type) ? type : ""}
        className={hero ? "h-12 rounded-xl" : undefined} onChange={(event) => onTypeChange(event.target.value)}>
        <NativeSelectOption value="">Sem tipo</NativeSelectOption>
        {availableTypes.map((item) => <NativeSelectOption key={item.id} value={item.id}>
          {item.name}{item.active ? "" : " (desativado)"}
        </NativeSelectOption>)}
      </NativeSelect>}
    </ValidatedField>
    {categoryField}
  </>;
}

export function InstallmentPreview({ plan, hint }: { plan: ReturnType<typeof installmentPlan>; hint: string }) {
  return <div role="status" className="text-sm tabular-nums">
    {plan ? <div className="flex flex-col gap-1 rounded-md border bg-muted/40 p-3">
      <p>Valor por parcela <strong>{currency.format(plan.regularCents / 100)}</strong></p>
      {plan.lastCents !== plan.regularCents && <p>Última parcela <strong>{currency.format(plan.lastCents / 100)}</strong></p>}
    </div> : <p className="text-muted-foreground">{hint}</p>}
  </div>;
}
