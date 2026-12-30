"use client";

import { useMemo, useId, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarDays } from "lucide-react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { saveEntry, saveEntryTemplate } from "@/lib/personal/actions";
import { templateEntryInput } from "@/lib/personal/templates";
import { categorySupports, templateInput, type EntryTemplate, directionInput, entryAmount, entryInput, financialMonthInput, installmentCountInput,
  type Category, type Entry, type EntryType } from "@/lib/personal/model";
import { firstMonth, installmentPlan, lastMonth } from "@/lib/personal/period";
import type { PurchaseReview } from "./purchase-draft";
import { ActionForm } from "./action-form";
import { prepareRules, suggestClassification, type RuleBook, type Suggestion } from "@/lib/personal/classification";
import { ClassificationSuggestion } from "./classification-suggestion";
import { EntryFields, InstallmentPreview, formatEntryAmount } from "./entry-fields";
import { ValidatedField } from "./form-errors";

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
export function EntryForm({ ruleBook, entry, review, template, templateOwner, categories, types, month, onSaved, hero }: {
  entry?: Entry;
  ruleBook?: RuleBook;
  template?: EntryTemplate;
  templateOwner?: string;
  review?: PurchaseReview;
  categories: Category[];
  types: EntryType[];
  month: string;
  onSaved?: (message: string) => void;
  /** Layout of the new-entry screen: nature pills, highlighted amount and a wide submit button. */
  hero?: boolean;
}) {
  const prefix = useId();
  const initial = entry ?? review?.expense;
  const defaults = initial ?? template;
  const savedTemplate = useRef<{ id: string; payload: string } | null>(null);
  const draft = useRef<{ id: string; payload: string } | null>(null);
  const [direction, setDirection] = useState<Entry["direction"] | "">(defaults?.direction ?? "");
  const [amount, setAmount] = useState(initial ? formatEntryAmount(initial.amount_cents) : "");
  const [type, setType] = useState(defaults?.entry_type_id ?? "");
  const [category, setCategory] = useState(defaults?.category_id ?? "");
  const [description, setDescription] = useState(template?.description ?? "");
  const [accepted, setAccepted] = useState<Suggestion>();
  const [dismissed, setDismissed] = useState(false);
  const rules = useMemo(() => ruleBook && !initial ? prepareRules(ruleBook.rules, categories, types) : [],
    [ruleBook, initial, categories, types]);
  const suggestion = accepted ?? suggestClassification(rules, description, direction, category, type);

  function clearSuggestion() {
    if (accepted?.category_id === category) setCategory("");
    if (accepted?.entry_type_id === type) setType("");
    setAccepted(undefined);
    setDismissed(false);
  }

  function toggleSuggestion() {
    if (dismissed) return setDismissed(false);
    if (accepted) return clearSuggestion();
    if (suggestion?.category_id) setCategory(suggestion.category_id);
    if (suggestion?.entry_type_id) setType(suggestion.entry_type_id);
    setAccepted(suggestion);
  }

  const [schedule, setSchedule] = useState<Entry["schedule"]>(defaults?.schedule ?? "once");
  const [selectedCompetence, setCompetence] = useState<string>();
  const [quantity, setQuantity] = useState(initial?.installment_count?.toString() ?? "");

  const competence = selectedCompetence ?? initial?.starts_on.slice(0, 7) ?? (template ? "-" : month);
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
    clearSuggestion();
    setDirection(selected.data);
    if (!types.some((item) => item.id === type && item.direction === selected.data && (!template || item.active))) setType("");
    if (!categories.some((item) => item.id === category && item.active && categorySupports(item, selected.data))) setCategory("");
    if (selected.data === "income" && isInstallment) setSchedule("once");
  }

  async function saveTemplate(form: FormData) {
    const values = new FormData();
    for (const name of Object.keys(templateInput.shape)) {
      const value = form.get(name);
      if (typeof value === "string") values.set(name, value);
    }
    const payload = JSON.stringify([...values]);
    if (savedTemplate.current?.payload !== payload) savedTemplate.current = { id: crypto.randomUUID(), payload };
    values.set("id", savedTemplate.current.id);
    values.set("owner", templateOwner ?? "");
    const result = await saveEntryTemplate(values);
    if (result.ok) savedTemplate.current = null;
    return result;
  }

  async function submit(form: FormData) {
    if (accepted && ruleBook) {
      form.set("rule_id", accepted.id);
      form.set("rule_owner", ruleBook.owner);
      if (accepted.category_id) form.set("suggested_category", "true");
      if (accepted.entry_type_id) form.set("suggested_type", "true");
    }
    if (template && templateOwner) {
      form.set("template_id", template.id);
      form.set("template_owner", templateOwner);
    }
    if (review) {
      form.set("submission_id", review.id);
      form.set("review_owner", review.owner);
    } else if (!entry) {
      const payload = JSON.stringify([...form]);
      if (draft.current?.payload !== payload) draft.current = { id: crypto.randomUUID(), payload };
      form.set("submission_id", draft.current.id);
    }
    const result = await saveEntry(form);
    if (result.ok && !entry && !review) {
      draft.current = null;
      savedTemplate.current = null;
      clearSuggestion();
      setDescription("");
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
    <ActionForm action={submit} label={entry ? "Salvar alterações" : template ? "Conferir lançamento" : "Adicionar lançamento"} reset={!entry && !review}
      disabled={!direction || !!installmentError} wide={hero} schema={template ? templateEntryInput : entryInput}
      confirm={template ? { previewField: "preview", submitLabel: "Confirmar lançamento" } : undefined}
      secondary={templateOwner && direction && !template
        ? { label: "Salvar como modelo", schema: templateInput, action: saveTemplate } : undefined}>
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <ValidatedField name="direction" labelId={prefix + "-natureza"} label={hero ? "O que deseja registrar?" : "Natureza do lançamento"}>
        {(control) => <RadioGroup name="direction" value={direction} onValueChange={chooseDirection} {...control}
          aria-labelledby={prefix + "-natureza"} required className="grid-cols-2 gap-2">
          {natures.map(({ value, label, icon: Icon, tone }) => <Label key={value} htmlFor={prefix + "-" + value}
            data-kind={value} data-active={direction === value}
            className={hero ? `entry-direction min-h-12 cursor-pointer justify-center rounded-full border bg-transparent px-4 focus-within:ring-[3px]
              focus-within:ring-ring/50 data-[active=true]:border-transparent data-[active=true]:bg-card data-[active=true]:shadow-sm`
              : "min-h-11 cursor-pointer rounded-md border bg-background px-3"}>
            <RadioGroupItem id={prefix + "-" + value} value={value} className={hero ? "sr-only" : undefined} />
            {hero && <Icon aria-hidden="true" className={`size-4 ${tone}`} />}{label}
          </Label>)}
        </RadioGroup>}
      </ValidatedField>
      {direction && <div className="flex flex-col gap-4">
        <EntryFields prefix={prefix} entry={initial} description={template?.description} direction={direction} categories={categories} types={types}
          onDescriptionChange={value => { clearSuggestion(); setDescription(value); }}
          suggestion={suggestion && <ClassificationSuggestion item={suggestion} direction={direction} applied={!!accepted}
            dismissed={dismissed} onDismiss={() => setDismissed(true)} onToggle={toggleSuggestion} />}
          amount={amount} onAmountChange={setAmount} type={type} onTypeChange={value => {
            setType(value);
            if (accepted?.entry_type_id) setAccepted(accepted.category_id ? { ...accepted, entry_type_id: null, type: null } : undefined);
          }}
          category={category} onCategoryChange={value => {
            setCategory(value);
            if (accepted?.category_id) setAccepted(accepted.entry_type_id ? { ...accepted, category_id: null, category: null } : undefined);
          }} total={isInstallment} hero={hero} />
        <ValidatedField name="schedule" labelId={prefix + "-schedule-label"} label="Modalidade">
          {(control) => <RadioGroup name="schedule" value={schedule} onValueChange={(value) => setSchedule(value as Entry["schedule"])}
            orientation="horizontal" aria-labelledby={prefix + "-schedule-label"} required {...control}
            className={`gap-0.5 rounded-lg border bg-muted p-1 ${direction === "expense" ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)]" : "grid-cols-2"}`}>
            {availableSchedules.map(({ value, label }) => <Label key={value} htmlFor={prefix + "-schedule-" + value}
              data-active={schedule === value}
              className="relative min-h-11 cursor-pointer justify-center rounded-md px-0.5 text-center text-[13px] hover:bg-background focus-within:outline-2 focus-within:outline-ring data-[active=true]:bg-primary data-[active=true]:text-primary-foreground">
              <RadioGroupItem className="sr-only" id={prefix + "-schedule-" + value} value={value} />{label}
            </Label>)}
          </RadioGroup>}
        </ValidatedField>
        {isInstallment && <ValidatedField name="installment_count" htmlFor={prefix + "-installments"}
          label="Quantidade de parcelas" local={installmentError || undefined}>
          {(control) => <Input id={prefix + "-installments"} name="installment_count" type="text" inputMode="numeric" pattern="[0-9]*"
            autoComplete="off" enterKeyHint="next" required {...control}
            value={quantity} onChange={(event) => setQuantity(event.target.value)} />}
        </ValidatedField>}
        {hasStartFields ? <div className="grid grid-cols-2 items-start gap-3">
          <input type="hidden" name="competence" value={competence} />
          <Field className="min-w-0">
            <FieldLabel htmlFor={prefix + "-start-month"}>Mês inicial</FieldLabel>
            <NativeSelect id={prefix + "-start-month"} data-field="competence" className="w-full capitalize" value={startMonth}
              onChange={(event) => setCompetence(startYear + "-" + event.target.value)} required>
              <NativeSelectOption value="" disabled>Selecione</NativeSelectOption>
              {monthOptions.map(({ value, label }) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
            </NativeSelect>
          </Field>
          <ValidatedField name="competence" htmlFor={prefix + "-start-year"} label="Ano inicial">
            {(control) => <Input id={prefix + "-start-year"} type="text" inputMode="numeric" pattern="(19|[2-9][0-9])[0-9]{2}"
              maxLength={4} autoComplete="off" value={startYear} required data-field="competence" {...control}
              onChange={(event) => setCompetence(event.target.value + "-" + startMonth)} />}
          </ValidatedField>
        </div> : <ValidatedField name="competence" htmlFor={prefix + "-competence"}
          label={<>{hero && <CalendarDays aria-hidden="true" className="size-4 text-muted-foreground" />}Competência</>}>
          {(control) => <Input id={prefix + "-competence"} name="competence" type="month" placeholder="AAAA-MM"
            pattern="(19[0-9]{2}|[2-9][0-9]{3})-(0[1-9]|1[0-2])" {...control}
            value={competence === "-" ? "" : competence} onChange={(event) => setCompetence(event.target.value || "-")} min={firstMonth} max={lastMonth} required />}
        </ValidatedField>}
        {schedule === "monthly" && <p className="text-sm text-muted-foreground">O valor se repete mensalmente a partir da competência inicial.</p>}
        {isInstallment && !installmentError && <InstallmentPreview plan={plan} hint={canCalculate
            ? "Selecione o mês e o ano iniciais para calcular as parcelas."
            : "Informe o valor total e a quantidade para calcular as parcelas."} />}
      </div>}
    </ActionForm>
  );
}
