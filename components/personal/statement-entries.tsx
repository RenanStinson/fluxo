"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { ChevronDown, CircleCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FeatureBadge } from "@/components/feature-badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { changeSeries, setConfirmation } from "@/lib/personal/actions";
import { confirmationInput, entryAmount, installmentCountInput, seriesDetailsInput, type Category, type Entry, type EntryType, type SeriesScope } from "@/lib/personal/model";
import { formatCompetence, installmentPlan, occurrenceKey, type Occurrence } from "@/lib/personal/period";
import { ActionForm } from "./action-form";
import { EntryFields, InstallmentPreview, formatEntryAmount } from "./entry-fields";
import { EntryForm } from "./entry-form";
import { DeleteForm } from "./financial-forms";
import { ValidatedField } from "./form-errors";
import { FinancialAmount, PeriodEntries } from "./period-entries";

type Classifications = { categories: Category[]; types: EntryType[] };

function SeriesMutationForm({ series, occurrence, month, categories, types, editing, onSaved }: Classifications & {
  series: Entry;
  occurrence: Occurrence;
  month: string;
  editing: boolean;
  onSaved: (message: string) => void;
}) {
  const prefix = useId();
  const scopeInput = useRef<HTMLSelectElement>(null);
  const [scope, setScope] = useState<SeriesScope>("month");
  const [amount, setAmount] = useState(formatEntryAmount(occurrence.amount_cents));
  const [type, setType] = useState(occurrence.entry_type_id ?? "");
  const [category, setCategory] = useState(occurrence.category_id ?? "");
  const [quantity, setQuantity] = useState(series.installment_count?.toString() ?? "");

  const installments = series.schedule === "installments";
  const entirePlan = editing && installments && scope === "all";
  const values = scope === "all" ? series : occurrence;
  const cents = entirePlan ? entryAmount.safeParse(amount) : null;
  const count = entirePlan ? installmentCountInput.safeParse(quantity) : null;
  const plan = cents?.success && count?.success ? installmentPlan(cents.data, count.data, series.starts_on.slice(0, 7)) : null;
  const invalidQuantity = entirePlan && !!quantity && (!count?.success || !!cents?.success && !plan);

  useEffect(() => { scopeInput.current?.focus(); }, []);

  const labels = installments
    ? { month: "Somente esta parcela", forward: "Esta parcela e as seguintes", all: "Todo o parcelamento" }
    : { month: "Somente este mês", forward: "Este mês e os próximos", all: "Toda a recorrência" };

  function selectScope(next: SeriesScope) {
    if (editing && (scope === "all" || next === "all")) {
      const entry = next === "all" ? series : occurrence;
      setAmount(formatEntryAmount(entry.amount_cents));
      setType(entry.entry_type_id ?? "");
      setCategory(entry.category_id ?? "");
    }
    setScope(next);
  }

  return <ActionForm action={async (form) => {
    const result = await changeSeries(form);
    if (result.ok) onSaved(result.message);
    return result;
  }} label={editing ? "Salvar alterações" : "Confirmar exclusão"} disabled={invalidQuantity}
    schema={editing ? seriesDetailsInput : undefined}
    confirm={editing ? undefined : `Excluir ${occurrence.description}, de ${formatCompetence(month)}? ${labels[scope]}.`}>
    <input type="hidden" name="id" value={series.id} />
    <input type="hidden" name="month" value={month} />
    <input type="hidden" name="operation" value={editing ? "edit" : "delete"} />
    <ValidatedField name="scope" htmlFor={prefix + "-scope"} label={editing ? "Alcance da alteração" : "Alcance da exclusão"}>
      {(control) => <NativeSelect ref={scopeInput} id={prefix + "-scope"} name="scope" className="w-full" value={scope}
        {...control} onChange={(event) => selectScope(event.target.value as SeriesScope)}>
        <NativeSelectOption value="month">{labels.month}</NativeSelectOption>
        {(!installments || !editing) && <NativeSelectOption value="forward">{labels.forward}</NativeSelectOption>}
        <NativeSelectOption value="all">{labels.all}</NativeSelectOption>
      </NativeSelect>}
    </ValidatedField>
    {editing && <>
      {scope !== "month" && <p className="text-sm text-muted-foreground">
        A edição substitui outras alterações neste alcance e mantém as exclusões já feitas.
      </p>}
      <EntryFields key={scope === "all" ? "series" : "occurrence"} prefix={prefix} entry={values}
        direction={series.direction} categories={categories} types={types} amount={amount}
        onAmountChange={setAmount} type={type} onTypeChange={setType} category={category}
        onCategoryChange={setCategory} total={entirePlan} />
      {entirePlan && <>
        <ValidatedField name="installment_count" htmlFor={prefix + "-quantity"} label="Quantidade de parcelas"
          local={invalidQuantity ? "Escolha pelo menos duas parcelas, com valor de pelo menos R$ 0,01 cada, que caibam no calendário." : undefined}>
          {(control) => <Input id={prefix + "-quantity"} name="installment_count" type="text" inputMode="numeric" pattern="[0-9]*"
            autoComplete="off" enterKeyHint="done" required {...control}
            value={quantity} onChange={(event) => setQuantity(event.target.value)} />}
        </ValidatedField>
        {!invalidQuantity && <InstallmentPreview plan={plan} hint="Informe o valor total e a quantidade para calcular as parcelas." />}
      </>}
    </>}
  </ActionForm>;
}

function EntryManagement({ series, occurrence, categories, types, onSaved, selected, hidden }: Classifications & {
  selected: boolean;
  hidden: boolean;
  series: Entry;
  occurrence: Occurrence;
  onSaved: (message: string) => void;
}) {
  const [operation, setOperation] = useState<"edit" | "delete" | null>(null);
  const prefix = useId();
  const panel = useRef<HTMLDivElement>(null);
  const month = occurrence.competence;
  const competence = formatCompetence(month);

  useEffect(() => {
    if (series.schedule !== "once" || !operation) return;
    const field = operation === "edit" ? "[name=amount]" : "button[type=submit]";
    panel.current?.querySelector<HTMLElement>(field)?.focus();
  }, [operation, series.schedule]);

  function announce(message: string) {
    setOperation(null);
    onSaved(message);
  }

  return <Collapsible defaultOpen={selected} className="group max-w-md">
    <CollapsibleTrigger asChild>
      <Button id={prefix} autoFocus={selected} type="button" variant="outline" size="sm" className="min-h-11 scroll-mt-36"
        aria-label={`Ver detalhes de ${occurrence.description} em ${competence}`}>
        Ver detalhes <ChevronDown aria-hidden="true" className="transition-transform group-data-[state=open]:rotate-180" />
      </Button>
    </CollapsibleTrigger>
    <CollapsibleContent ref={panel} className="mt-3 space-y-3 rounded-md border bg-background p-3">
      {!operation && series.schedule !== "once" && <dl className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
        <div><dt>Competência inicial</dt><dd className="font-medium text-foreground">{formatCompetence(series.starts_on.slice(0, 7))}</dd></div>
        {series.schedule === "installments" && <div><dt>Valor total cadastrado</dt>
          <dd className="font-medium text-foreground"><FinancialAmount cents={series.amount_cents} hidden={hidden} /></dd></div>}
      </dl>}
      {operation ? <>
        {series.schedule !== "once" ? <SeriesMutationForm key={operation} series={series} occurrence={occurrence}
          month={month} editing={operation === "edit"} categories={categories} types={types} onSaved={announce} />
          : operation === "edit" ? <EntryForm entry={series} categories={categories} types={types} month={month} onSaved={announce} />
            : <DeleteForm id={series.id} kind="entry" label="Confirmar exclusão" onSaved={announce}
              confirm={`Excluir ${occurrence.description}, de ${competence}?`} />}
        <Button type="button" variant="ghost" size="sm" onClick={() => {
          setOperation(null);
          document.getElementById(prefix)?.focus();
        }}>Cancelar</Button>
      </> : <div className="flex flex-wrap gap-2 max-sm:[&_[data-slot=button]]:min-h-11">
        <Button type="button" variant="outline" size="sm" onClick={() => setOperation("edit")}>Editar</Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setOperation("delete")}>Excluir</Button>
      </div>}
      {!operation && series.schedule === "monthly" && (series.ends_on
        ? <p className="text-sm text-muted-foreground">Recorrência válida até {formatCompetence(series.ends_on.slice(0, 7))}.</p>
        : <ActionForm action={async (form) => {
          const result = await changeSeries(form);
          if (result.ok) announce(result.message);
          return result;
        }} label="Encerrar recorrência"
          confirm={`Encerrar após ${competence}? As ocorrências até esse mês serão preservadas.`}>
          <input type="hidden" name="id" value={series.id} />
          <input type="hidden" name="month" value={month} />
          <input type="hidden" name="operation" value="end" />
          <input type="hidden" name="scope" value="forward" />
        </ActionForm>)}
    </CollapsibleContent>
  </Collapsible>;
}

function ConfirmationButton({ owner, item, confirmed, onFiltered }: {
  owner: string;
  item: Occurrence;
  confirmed: boolean;
  onFiltered?: (message: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const status = item.direction === "income" ? "Recebida" : "Paga";
  const action = confirmed ? "Desfazer" : item.direction === "income" ? "Marcar como recebida" : "Marcar como paga";

  function submit() {
    const input = confirmationInput.safeParse({ owner, entry: item.id, month: item.competence, confirmed: !confirmed });
    if (!input.success) {
      setError("Atualize o Extrato e confira o lançamento.");
      return;
    }
    setError("");
    startTransition(async () => {
      try {
        const result = await setConfirmation(input.data);
        if (result.ok) onFiltered?.(result.message);
        else setError(result.message);
      } catch {
        setError("Falha na conexão. Atualize o Extrato para conferir se a alteração foi salva.");
      }
    });
  }

  return <div>
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span role="status" className={confirmed ? "inline-flex items-center gap-1 font-medium text-positive" : "text-muted-foreground"}>
        {confirmed && <CircleCheck aria-hidden="true" className="size-4" />}
        {confirmed ? status : "A conferir"}
      </span>
      <Button type="button" variant={confirmed ? "ghost" : "secondary"} size="sm" className="min-h-11"
        aria-label={`${action} · ${item.description} em ${formatCompetence(item.competence)}`}
        aria-busy={pending} aria-disabled={pending} onClick={() => { if (!pending) submit(); }}>
        {pending ? "Salvando…" : action} <FeatureBadge feature="FLX-06" />
      </Button>
    </div>
    {error && <p role="alert" className="mt-1 text-sm text-destructive">{error}</p>}
  </div>;
}

export function StatementEntries({ reviewOwner, confirmed, filtered, occurrences, hidden, series, categories, types, emptyMessage, focusId }: Classifications & {
  reviewOwner?: string;
  confirmed?: Set<string>;
  filtered?: boolean;
  hidden: boolean;
  focusId?: string;
  occurrences: Occurrence[];
  series: Entry[];
  emptyMessage: string;
}) {
  const [notice, setNotice] = useState({ message: "" });
  const status = useRef<HTMLDivElement>(null);
  const records = new Map(series.map((entry) => [entry.id, entry]));
  useEffect(() => {
    if (notice.message) status.current?.focus();
  }, [notice]);

  return <>
    <div ref={status} role="status" tabIndex={-1} className={notice.message ? "mb-2 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" : "sr-only"}>
      {notice.message && <Alert role="presentation"><CircleCheck aria-hidden="true" /><AlertDescription>{notice.message}</AlertDescription></Alert>}
    </div>
    <PeriodEntries entries={occurrences} hidden={hidden} categories={categories} types={types} showCompetence emptyMessage={emptyMessage} controls={(occurrence) => {
      const entry = records.get(occurrence.id);
      return entry && <div className="flex flex-wrap items-start gap-2">
        {reviewOwner && <ConfirmationButton owner={reviewOwner} item={occurrence}
          confirmed={confirmed?.has(occurrenceKey(occurrence)) ?? false}
          onFiltered={filtered ? (message) => setNotice({ message }) : undefined} />}
        <EntryManagement series={entry} occurrence={occurrence} selected={focusId === occurrence.id} hidden={hidden}
          categories={categories} types={types} onSaved={(message) => setNotice({ message })} />
      </div>;
    }} />
  </>;
}
