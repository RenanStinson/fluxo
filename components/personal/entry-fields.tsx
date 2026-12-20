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
  category, onCategoryChange, total }: {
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
}) {
  const [amountError, setAmountError] = useState("");
  const availableTypes = types.filter((item) => item.direction === direction
    && (item.active || item.id === type && item.id === entry?.entry_type_id));
  const availableCategories = categories.filter((item) => categorySupports(item, direction)
    && (item.active || item.id === category && item.id === entry?.category_id));
  return <>
    <div className="space-y-1.5">
      <Label htmlFor={prefix + "-amount"}>{total ? "Valor total da compra (R$)" : "Valor (R$)"}</Label>
      <Input id={prefix + "-amount"} name="amount" inputMode="decimal" enterKeyHint="next" autoComplete="off" placeholder="0,00" value={amount}
        maxLength={18} aria-invalid={amountError ? true : undefined}
        aria-describedby={amountError ? prefix + "-amount-error" : undefined} required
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
        }} />
      {amountError && <p id={prefix + "-amount-error"} role="alert" className="text-sm text-negative">{amountError}</p>}
    </div>
    <div className="space-y-1.5">
      <Label htmlFor={prefix + "-description"}>Descrição</Label>
      <Input id={prefix + "-description"} name="description" defaultValue={entry?.description} maxLength={120} required />
    </div>
    <div className="space-y-1.5">
      <Label htmlFor={prefix + "-type"}>Tipo</Label>
      <NativeSelect id={prefix + "-type"} name="entry_type_id" value={availableTypes.some((item) => item.id === type) ? type : ""}
        onChange={(event) => onTypeChange(event.target.value)}>
        <NativeSelectOption value="">Sem tipo</NativeSelectOption>
        {availableTypes.map((item) => <NativeSelectOption key={item.id} value={item.id}>
          {item.name}{item.active ? "" : " (desativado)"}
        </NativeSelectOption>)}
      </NativeSelect>
    </div>
    <div className="space-y-1.5">
      <Label htmlFor={prefix + "-category"}>Categoria</Label>
      <NativeSelect id={prefix + "-category"} name="category_id"
        value={availableCategories.some((item) => item.id === category) ? category : ""}
        onChange={(event) => onCategoryChange(event.target.value)}>
        <NativeSelectOption value="">Sem categoria</NativeSelectOption>
        {availableCategories.map((item) => <NativeSelectOption key={item.id} value={item.id}>
          {item.name}{item.active ? "" : " (desativada)"}
        </NativeSelectOption>)}
      </NativeSelect>
    </div>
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
