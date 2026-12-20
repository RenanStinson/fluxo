import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PageReveal } from "@/components/personal/page-content";
import { StatementEntries } from "@/components/personal/statement-entries";
import { StatementFilters } from "@/components/personal/statement-filters";
import { personalWorkspace, readFinancialData } from "@/lib/personal/data";
import { currentFinancialDate, lastMonth, monthlySummary, selectedMonth } from "@/lib/personal/period";
import { filterOccurrences, statementFilters, statementHistory, statementHistoryYears, statementHref } from "@/lib/personal/statement";

export default async function StatementPage({ searchParams }: PageProps<"/extrato">) {
  const workspace = await personalWorkspace();
  const query = await searchParams;
  const today = currentFinancialDate();
  const month = selectedMonth(query.mes, today);
  const showHistory = query.ano !== undefined;
  const data = await readFinancialData(workspace, showHistory ? lastMonth : month);
  const history = showHistory ? statementHistoryYears(data.entries, today, query.ano) : undefined;
  const filters = statementFilters(query, data.categories, data.types);
  const entries = history
    ? statementHistory(data.entries, data.adjustments, history.year, today)
    : monthlySummary(data.entries, month, data.adjustments).occurrences;
  const occurrences = filterOccurrences(entries, filters);
  const visibleIds = new Set(occurrences.map(({ id }) => id));
  const emptyMessage = Object.values(filters).some(Boolean)
    ? "Nenhuma movimentação corresponde aos filtros. Ajuste ou limpe os filtros para continuar."
    : "Nenhuma movimentação neste período.";

  return <PageReveal>
    <Card>
      <CardHeader className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{history ? `Movimentações de ${history.year}` : "Movimentações do mês"}</h2>
          <Button asChild size="sm" className="hidden md:inline-flex">
            <Link href={`/lancamentos/novo?mes=${month}`}><Plus aria-hidden="true" /> Novo lançamento</Link>
          </Button>
        </div>
        <StatementFilters month={month} currentYear={Number(today.slice(0, 4))} history={history} filters={filters}
          categories={data.categories} types={data.types} />
      </CardHeader>
      <CardContent>
        {occurrences.length > 0 && <p className="border-b pb-2 text-sm text-muted-foreground" role="status">
          {occurrences.length === 1 ? "1 movimentação" : `${occurrences.length} movimentações`}
        </p>}
        <StatementEntries key={statementHref(month, filters, history?.year)} occurrences={occurrences}
          series={data.entries.filter(({ id }) => visibleIds.has(id))} categories={data.categories} types={data.types}
          emptyMessage={emptyMessage} />
      </CardContent>
    </Card>
  </PageReveal>;
}
