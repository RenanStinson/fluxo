import type { ReactNode } from "react";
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

  return <ul className="divide-y">
    {entries.map((item) => {
      const income = item.direction === "income";
      const category = categoriesById.get(item.category_id ?? "");
      const modality = item.installment ? "Parcelamento" : item.schedule === "monthly" ? "Recorrente mensal" : "Única";
      const installment = item.installment ? `Parcela ${item.installment} de ${item.installment_count}` : null;
      const frequency = showCompetence ? modality : installment ?? (item.schedule === "monthly" ? modality : null);
      return <li key={`${item.id}:${item.competence}`} className="space-y-2 py-3">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0 flex-1 basis-48">
            <p className="break-words font-medium">{item.description}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {income ? "Receita" : "Despesa"}{frequency && ` · ${frequency}`}{showCompetence && installment && ` · ${installment}`}
            </p>
            <dl className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted-foreground">
              {showCompetence && <div><dt className="inline font-medium">Competência</dt>{" "}<dd className="inline">
                <time dateTime={item.competence}>{formatCompetence(item.competence)}</time>
              </dd></div>}
              <div><dt className="inline font-medium">Categoria:</dt>{" "}<dd className="inline break-words">
                {category && <span className="mr-1.5"><CategoryMark category={category} /></span>}
                {category?.name ?? "Sem categoria"}
              </dd></div>
              <div><dt className="inline font-medium">Tipo:</dt>{" "}<dd className="inline break-words">
                {typeNames.get(item.entry_type_id ?? "") ?? "Sem tipo"}
              </dd></div>
            </dl>
          </div>
          <span className="shrink-0 font-semibold tabular-nums">
            <FinancialAmount cents={income ? item.amount_cents : -item.amount_cents} hidden={hidden} />
          </span>
        </div>
        {controls?.(item)}
      </li>;
    })}
  </ul>;
}
