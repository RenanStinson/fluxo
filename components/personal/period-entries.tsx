import type { ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { Category, NamedItem } from "@/lib/personal/model";
import { formatCompetence, type Occurrence } from "@/lib/personal/period";
import { CategoryMark } from "./category-mark";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function FinancialAmount({ cents, hidden = false }: { cents: number; hidden?: boolean }) {
  return hidden ? <>
    <span aria-hidden="true">••••</span>
    <span className="sr-only">Valor oculto</span>
  </> : currency.format(cents / 100);
}

export function PeriodEntries({ entries, categories, types, hidden, controls, showCompetence, emptyMessage }: {
  entries: Occurrence[];
  categories: Category[];
  types: NamedItem[];
  hidden?: boolean;
  controls?: (entry: Occurrence) => ReactNode;
  showCompetence?: boolean;
  emptyMessage?: string;
}) {
  if (!entries.length) {
    return <Alert><AlertDescription>{emptyMessage ?? "Nenhum lançamento para este mês."}</AlertDescription></Alert>;
  }

  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  const typeNames = new Map(types.map(({ id, name }) => [id, name]));
  // In the history, consecutive occurrences of the same month share a heading, like the day groups of a bank statement.
  const groups: { competence: string; items: Occurrence[] }[] = [];
  for (const item of entries) {
    const last = groups.at(-1);
    if (showCompetence && last?.competence === item.competence) last.items.push(item);
    else if (!showCompetence && last) last.items.push(item);
    else groups.push({ competence: item.competence, items: [item] });
  }

  const row = (item: Occurrence) => {
    const income = item.direction === "income";
    const category = categoriesById.get(item.category_id ?? "");
    const frequency = item.installment ? `Parcela ${item.installment} de ${item.installment_count}`
      : item.schedule === "monthly" ? "Recorrente mensal" : "Única";
    const details = [category?.name ?? "Sem categoria", typeNames.get(item.entry_type_id ?? "") ?? "Sem tipo", frequency];
    return <li key={`${item.id}:${item.competence}`} className="statement-row flex flex-col gap-2.5 rounded-2xl border bg-card p-3.5 sm:p-4">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 sm:grid-cols-[auto_minmax(0,1fr)_fit-content(40%)]">
        {category ? <CategoryMark category={category} large />
          : <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full border bg-background text-muted-foreground">
            {income ? <Plus className="size-4" /> : <Minus className="size-4" />}
          </span>}
        <div className="min-w-0 wrap-anywhere">
          <p className="wrap-anywhere font-semibold">{item.description}</p>
          <p className="text-xs text-muted-foreground">
            <span className="sr-only">{income ? "Receita" : "Despesa"}. </span>{details.join(" · ")}
          </p>
        </div>
        <p className={`col-start-2 min-w-0 text-left font-semibold tabular-nums wrap-anywhere sm:col-start-3 sm:text-right ${hidden ? "" : income ? "text-positive" : "text-negative"}`}>
          {!hidden && <span aria-hidden="true">{income ? "+" : "−"}</span>}
          <FinancialAmount cents={item.amount_cents} hidden={hidden} />
        </p>
      </div>
      {controls?.(item)}
    </li>;
  };

  return <div className="space-y-5">
    {groups.map(({ competence, items }) => <section key={competence} aria-label={showCompetence ? formatCompetence(competence) : undefined}>
      {showCompetence && <h3 className="mb-2 px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        <time dateTime={competence}>{formatCompetence(competence)}</time>
      </h3>}
      <ul className="grid gap-2">{items.map(row)}</ul>
    </section>)}
  </div>;
}
