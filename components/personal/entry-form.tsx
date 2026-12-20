"use client";

import { useId, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarDays } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { saveEntry } from "@/lib/personal/actions";
import { categorySupports, directionInput, entryAmount, financialMonthInput, installmentCountInput,
  type Category, type Entry, type EntryType } from "@/lib/personal/model";
import { firstMonth, installmentPlan, lastMonth } from "@/lib/personal/period";
import { ActionForm } from "./action-form";
import { EntryFields, InstallmentPreview, formatEntryAmount } from "./entry-fields";

const monthNames = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });
const monthOptions = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1).padStart(2, "0"), label: monthNames.format(new Date(Date.UTC(2026, index, 1))),
}));
const natures = [
  { value: "expense", label: "Despesa", icon: ArrowUpRight, tone: "text-negative" },
  { value: "income", label: "Receita", icon: ArrowDownLeft, tone: "text-positive" },
] as const;
const incomeSchedules = [
  { value: "once", label: "Única" },
  { value: "monthly", label: "Recorrente" },
] as const;
const expenseSchedules = [
  ...incomeSchedules,
  { value: "installments", label: "Parcelamento" },
] as const;
export function EntryForm({ entry, categories, types, month, onSaved, hero }: {
  entry?: Entry;
  categories: Category[];
  types: EntryType[];
  month: string;
  onSaved?: (message: string) => void;
  /** Layout of the new-entry screen: nature pills, highlighted amount and a wide submit button. */
  hero?: boolean;
}) {
  const prefix = useId();
  const draft = useRef<{ id: string; payload: string } | null>(null);
  const [direction, setDirection] = useState<Entry["direction"] | "">(entry?.direction ?? "");
  const [amount, setAmount] = useState(entry ? formatEntryAmount(entry.amount_cents) : "");
  const [type, setType] = useState(entry?.entry_type_id ?? "");
  const [category, setCategory] = useState(entry?.category_id ?? "");
  const [schedule, setSchedule] = useState<Entry["schedule"]>(entry?.schedule ?? "once");
  const [selectedCompetence, setCompetence] = useState<string>();
  const [quantity, setQuantity] = useState(entry?.installment_count?.toString() ?? "");

  const competence = selectedCompetence ?? entry?.starts_on.slice(0, 7) ?? month;
  const [startYear, startMonth] = competence.split("-");
  const isInstallment = schedule === "installments";
  const hasStartFields = schedule !== "once";
  const availableSchedules = direction === "expense" ? expenseSchedules : incomeSchedules;
  const total = isInstallment ? entryAmount.safeParse(amount) : null;
  const count = isInstallment ? installmentCountInput.safeParse(quantity) : null;
  const validMonth = financialMonthInput.safeParse(competence).success;
  const canCalculate = total?.success && count?.success;
  const plan = canCalculate ? installmentPlan(total.data, count.data, competence) : null;
  let installmentError = "";
  if (isInstallment && quantity && !count?.success) {
    installmentError = "Informe um número inteiro de pelo menos duas parcelas.";
  } else if (canCalculate && count.data > total.data) {
    installmentError = "O valor total deve garantir pelo menos R$ 0,01 por parcela.";
  } else if (canCalculate && validMonth && !plan) {
    installmentError = "Reduza a quantidade ou antecipe o início para que as parcelas caibam no calendário.";
  }

  function chooseDirection(value: string) {
    const selected = directionInput.safeParse(value);
    if (!selected.success) return;
    setDirection(selected.data);
    if (!types.some((item) => item.id === type && item.direction === selected.data)) setType("");
    if (!categories.some((item) => item.id === category && item.active && categorySupports(item, selected.data))) setCategory("");
    if (selected.data === "income" && isInstallment) setSchedule("once");
  }

  async function submit(form: FormData) {
    if (!entry) {
      const payload = JSON.stringify([...form]);
      if (draft.current?.payload !== payload) draft.current = { id: crypto.randomUUID(), payload };
      form.set("submission_id", draft.current.id);
    }
    const result = await saveEntry(form);
    if (result.ok && !entry) {
      draft.current = null;
      setDirection("");
      setAmount("");
      setType("");
      setCategory("");
      setSchedule("once");
      setCompetence(undefined);
      setQuantity("");
    }
    if (result.ok) onSaved?.(result.message);
    return result;
  }

  return (
    <ActionForm action={submit} label={entry ? "Salvar alterações" : "Adicionar lançamento"} reset={!entry}
      disabled={!direction || !!installmentError} wide={hero}>
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <div className="space-y-2">
        <p id={prefix + "-natureza"} className="text-sm font-medium">Natureza do lançamento</p>
        <RadioGroup name="direction" value={direction} onValueChange={chooseDirection}
          aria-labelledby={prefix + "-natureza"} required className="grid-cols-2 gap-2">
          {natures.map(({ value, label, icon: Icon, tone }) => <Label key={value} htmlFor={prefix + "-" + value}
            data-active={direction === value}
            className={hero ? `min-h-12 cursor-pointer justify-center rounded-full border bg-transparent px-4 focus-within:ring-[3px]
              focus-within:ring-ring/50 data-[active=true]:border-transparent data-[active=true]:bg-card data-[active=true]:shadow-sm`
              : "min-h-11 cursor-pointer rounded-md border bg-background px-3"}>
            <RadioGroupItem id={prefix + "-" + value} value={value} className={hero ? "sr-only" : undefined} />
            {hero && <Icon aria-hidden="true" className={`size-4 ${tone}`} />}{label}
          </Label>)}
        </RadioGroup>
      </div>
      {direction && <div className="space-y-4">
        <EntryFields prefix={prefix} entry={entry} direction={direction} categories={categories} types={types}
          amount={amount} onAmountChange={setAmount} type={type} onTypeChange={setType}
          category={category} onCategoryChange={setCategory} total={isInstallment} hero={hero} />
        <div className="space-y-1.5">
          <p id={prefix + "-schedule-label"} className="text-sm font-medium">Modalidade</p>
          <RadioGroup name="schedule" value={schedule} onValueChange={(value) => setSchedule(value as Entry["schedule"])}
            orientation="horizontal" aria-labelledby={prefix + "-schedule-label"} required
            className={`gap-0.5 rounded-lg border bg-muted p-1 ${direction === "expense" ? "grid-cols-[1fr_1fr_1.2fr]" : "grid-cols-2"}`}>
            {availableSchedules.map(({ value, label }) => <Label key={value} htmlFor={prefix + "-schedule-" + value}
              data-active={schedule === value}
              className="relative min-h-11 cursor-pointer justify-center rounded-md px-0.5 text-center text-[13px] hover:bg-background focus-within:outline-2 focus-within:outline-ring data-[active=true]:bg-primary data-[active=true]:text-primary-foreground">
              <RadioGroupItem className="sr-only" id={prefix + "-schedule-" + value} value={value} />{label}
            </Label>)}
          </RadioGroup>
        </div>
        {isInstallment && <div className="space-y-1.5">
          <Label htmlFor={prefix + "-installments"}>Quantidade de parcelas</Label>
          <Input id={prefix + "-installments"} name="installment_count" type="text" inputMode="numeric" pattern="[0-9]*"
            autoComplete="off" enterKeyHint="next"
            value={quantity} onChange={(event) => setQuantity(event.target.value)} required
            aria-invalid={installmentError ? true : undefined}
            aria-describedby={installmentError ? prefix + "-installment-error" : undefined} />
          {installmentError && <p id={prefix + "-installment-error"} role="alert" className="text-sm text-negative">
            {installmentError}
          </p>}
        </div>}
        {hasStartFields ? <div className="grid grid-cols-2 gap-3">
          <input type="hidden" name="competence" value={competence} />
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor={prefix + "-start-month"}>Mês inicial</Label>
            <NativeSelect id={prefix + "-start-month"} className="w-full capitalize" value={startMonth}
              onChange={(event) => setCompetence(startYear + "-" + event.target.value)} required>
              <NativeSelectOption value="" disabled>Selecione</NativeSelectOption>
              {monthOptions.map(({ value, label }) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={prefix + "-start-year"}>Ano inicial</Label>
            <Input id={prefix + "-start-year"} type="text" inputMode="numeric" pattern="(19|[2-9][0-9])[0-9]{2}" maxLength={4}
              autoComplete="off" value={startYear}
              onChange={(event) => setCompetence(event.target.value + "-" + startMonth)} required />
          </div>
        </div> : <div className="space-y-1.5">
          <Label htmlFor={prefix + "-competence"}>{hero && <CalendarDays aria-hidden="true" className="size-4 text-muted-foreground" />}Competência</Label>
          <Input id={prefix + "-competence"} name="competence" type="month" placeholder="AAAA-MM"
            pattern="(19[0-9]{2}|[2-9][0-9]{3})-(0[1-9]|1[0-2])"
            value={competence} onChange={(event) => setCompetence(event.target.value || "-")} min={firstMonth} max={lastMonth} required />
        </div>}
        {schedule === "monthly" && <p className="text-sm text-muted-foreground">O valor se repete mensalmente a partir da competência inicial.</p>}
        {isInstallment && !installmentError && <InstallmentPreview plan={plan} hint={canCalculate
            ? "Selecione o mês e o ano iniciais para calcular as parcelas."
            : "Informe o valor total e a quantidade para calcular as parcelas."} />}
      </div>}
    </ActionForm>
  );
}
