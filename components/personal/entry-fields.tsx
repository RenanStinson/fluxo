"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { categorySupports, entryAmount, type Category, type Entry, type EntryType } from "@/lib/personal/model";
import type { installmentPlan } from "@/lib/personal/period";

const decimal = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const invalidAmount = "Informe um valor maior que R$ 0,00, com até duas casas decimais.";

export function formatEntryAmount(cents: number) {
  return decimal.format(cents / 100);
}

export function EntryFields({ prefix, entry, direction, categories, types, amount, onAmountChange, type, onTypeChange,
  category, onCategoryChange, total, hero }: {
  prefix: string;
  entry?: Entry;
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
  /** New-entry screen: the amount is the highlight, with the category right below it in the same block. */
  hero?: boolean;
}) {
  const [amountError, setAmountError] = useState("");
  const availableTypes = types.filter((item) => item.direction === direction
    && (item.active || item.id === type && item.id === entry?.entry_type_id));
  const availableCategories = categories.filter((item) => categorySupports(item, direction)
    && (item.active || item.id === category && item.id === entry?.category_id));

  const amountInput = <Input id={prefix + "-amount"} name="amount" inputMode="decimal" enterKeyHint="next" autoComplete="off"
    placeholder="0,00" value={amount} maxLength={18} aria-invalid={amountError ? true : undefined}
    aria-describedby={amountError ? prefix + "-amount-error" : undefined} required
    className={hero ? "h-16 min-w-0 border-0 bg-transparent! px-0 text-4xl font-medium tracking-tight shadow-none focus-visible:ring-0" : undefined}
    onChange={(event) => {
      const value = event.target.value;
      onAmountChange(value);
      event.currentTarget.setCustomValidity(value && !entryAmount.safeParse(value).success ? invalidAmount : "");
      setAmountError("");
    }}
    onBlur={(event) => {
      if (!event.currentTarget.value) return;
      const parsed = entryAmount.safeParse(event.currentTarget.value);
      event.currentTarget.setCustomValidity(parsed.success ? "" : invalidAmount);
      setAmountError(parsed.success ? "" : invalidAmount);
      if (parsed.success) onAmountChange(formatEntryAmount(parsed.data));
    }} />;
  const amountMessage = amountError && <p id={prefix + "-amount-error"} role="alert" className="text-sm text-negative">{amountError}</p>;
  const amountLabel = total ? "Valor total da compra (R$)" : "Valor (R$)";

  const categoryField = <div className="space-y-1.5">
    <Label htmlFor={prefix + "-category"} className={hero ? "text-muted-foreground" : undefined}>Categoria</Label>
    <NativeSelect id={prefix + "-category"} name="category_id" className={hero ? "h-12 w-full rounded-xl border-0 bg-secondary!" : undefined}
      value={availableCategories.some((item) => item.id === category) ? category : ""}
      onChange={(event) => onCategoryChange(event.target.value)}>
      <NativeSelectOption value="">Sem categoria</NativeSelectOption>
      {availableCategories.map((item) => <NativeSelectOption key={item.id} value={item.id}>
        {item.name}{item.active ? "" : " (desativada)"}
      </NativeSelectOption>)}
    </NativeSelect>
  </div>;

  return <>
    {hero ? <div className="space-y-3 rounded-3xl border bg-card p-4 shadow-sm has-[input:focus-visible]:ring-[3px]
      has-[input:focus-visible]:ring-ring/50 [&_[data-slot=native-select-wrapper]]:w-full">
      <div>
        <Label htmlFor={prefix + "-amount"} className="text-muted-foreground">{amountLabel}</Label>
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="text-2xl text-muted-foreground">R$</span>
          {amountInput}
        </div>
        {amountMessage}
      </div>
      {categoryField}
    </div> : <div className="space-y-1.5">
      <Label htmlFor={prefix + "-amount"}>{amountLabel}</Label>
      {amountInput}
      {amountMessage}
    </div>}
    <div className="space-y-1.5">
      <Label htmlFor={prefix + "-description"}>Descrição</Label>
      <Input id={prefix + "-description"} name="description" defaultValue={entry?.description} maxLength={120} required
        className={hero ? "h-12 rounded-xl" : undefined} />
    </div>
    <div className="space-y-1.5">
      <Label htmlFor={prefix + "-type"}>Tipo</Label>
      <NativeSelect id={prefix + "-type"} name="entry_type_id" value={availableTypes.some((item) => item.id === type) ? type : ""}
        className={hero ? "h-12 rounded-xl" : undefined} onChange={(event) => onTypeChange(event.target.value)}>
        <NativeSelectOption value="">Sem tipo</NativeSelectOption>
        {availableTypes.map((item) => <NativeSelectOption key={item.id} value={item.id}>
          {item.name}{item.active ? "" : " (desativado)"}
        </NativeSelectOption>)}
      </NativeSelect>
    </div>
    {!hero && categoryField}
  </>;
}

export function InstallmentPreview({ plan, hint }: { plan: ReturnType<typeof installmentPlan>; hint: string }) {
  return <div role="status" className="text-sm tabular-nums">
    {plan ? <div className="space-y-1 rounded-md border bg-muted/40 p-3">
      <p>Valor por parcela <strong>{currency.format(plan.regularCents / 100)}</strong></p>
      {plan.lastCents !== plan.regularCents && <p>Última parcela <strong>{currency.format(plan.lastCents / 100)}</strong></p>}
    </div> : <p className="text-muted-foreground">{hint}</p>}
  </div>;
}
