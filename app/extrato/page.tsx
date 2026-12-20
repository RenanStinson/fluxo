import { Suspense } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EntryForm } from "@/components/personal/entry-form";
import { StatementEntries } from "@/components/personal/statement-entries";
import { StatementFilters } from "@/components/personal/statement-filters";
import { WorkspaceFrame } from "@/components/personal/workspace-frame";
import { personalWorkspace, readAppearance, readFinancialData } from "@/lib/personal/data";
import { currentFinancialDate, lastMonth, monthlySummary, selectedMonth } from "@/lib/personal/period";
import { filterOccurrences, statementFilters, statementHistory, statementHistoryYears, statementHref } from "@/lib/personal/statement";

async function Statement({ searchParams }: PageProps<"/extrato">) {
  const workspace = await personalWorkspace();
  const query = await searchParams;
  const today = currentFinancialDate();
  const month = selectedMonth(query.mes, today);
  const showHistory = query.ano !== undefined;
  const [appearance, data] = await Promise.all([
    readAppearance(workspace), readFinancialData(workspace, showHistory ? lastMonth : month),
  ]);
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

  return <WorkspaceFrame appearance={appearance} email={workspace.user.email} section="statement" month={month}>
    <Card>
      <CardHeader className="gap-4">
        <h2 className="text-lg font-semibold">{history ? `Movimentações de ${history.year}` : "Movimentações do mês"}</h2>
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
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Card id="novo-lancamento" className="scroll-mt-4">
        <CardHeader><h2 className="text-lg font-semibold">Novo lançamento</h2></CardHeader>
        <CardContent><EntryForm categories={data.categories} types={data.types} month={month} /></CardContent>
      </Card>
    </div>
  </WorkspaceFrame>;
}

export default function StatementPage(props: PageProps<"/extrato">) {
  return <Suspense fallback={<main className="mx-auto p-8">Carregando extrato…</main>}>
    <Statement {...props} />
  </Suspense>;
}
