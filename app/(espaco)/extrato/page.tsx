import Link from "next/link";
import { FileUp, Plus } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FeatureBadge } from "@/components/feature-badge";
import { Button } from "@/components/ui/button";
import { PageReveal } from "@/components/personal/page-content";
import { ConfirmationSummary } from "@/components/personal/confirmation-summary";
import { StatementEntries } from "@/components/personal/statement-entries";
import { StatementExport } from "@/components/personal/statement-export";
import { releasedFeature } from "@/lib/beta/model";
import { dashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
import { StatementFilters } from "@/components/personal/statement-filters";
import { personalWorkspace, readConfirmations, readFinancialData } from "@/lib/personal/data";
import { identifier } from "@/lib/personal/model";
import { currentFinancialDate, lastMonth, monthlySummary, selectedMonth } from "@/lib/personal/period";
import { confirmationSummary, filterOccurrences, statementFilters, statementHistory, statementHistoryYears, statementHref } from "@/lib/personal/statement";

export default async function StatementPage({ searchParams }: PageProps<"/extrato">) {
  const workspace = await personalWorkspace();
  const query = await searchParams;
  const today = currentFinancialDate();
  const month = selectedMonth(query.mes, today);
  const showHistory = query.ano !== undefined;
  // The history view lists every year with entries, so it reads the whole history; a month reads only itself.
  const review = releasedFeature("FLX-06");
  const [data, hidden] = await Promise.all([
    readFinancialData(workspace, showHistory ? { to: lastMonth } : { from: month, to: month }),
    dashboardValuesHidden(workspace.user.id),
  ]);
  const history = showHistory ? statementHistoryYears(data.entries, today, query.ano) : undefined;
  const filters = statementFilters(review ? query : { ...query, conferencia: undefined }, data.categories, data.types);
  const confirmations = review && await readConfirmations(workspace,
    history ? history.year + "-01" : month, history ? history.year + "-12" : month);
  const entries = history
    ? statementHistory(data.entries, data.adjustments, history.year, today)
    : monthlySummary(data.entries, month, data.adjustments).occurrences;
  const summary = confirmations && confirmationSummary(entries, confirmations);
  const occurrences = filterOccurrences(entries, filters, summary?.confirmed);
  const visibleIds = new Set(occurrences.map(({ id }) => id));
  const requested = !history && query.mes === month ? identifier.safeParse(query.ocorrencia).data : undefined;
  const focusId = requested && visibleIds.has(requested) ? requested : undefined;
  let emptyMessage = Object.values(filters).some(Boolean)
    ? "Nenhuma movimentação corresponde aos filtros. Ajuste ou limpe os filtros para continuar."
    : "Nenhuma movimentação neste período.";
  if (filters.conferencia === "pendente" && summary && entries.length && summary.pending === 0) {
    emptyMessage = "Tudo conferido neste período. Selecione Ver todas para revisar as movimentações.";
  }

  return <PageReveal>
    <section aria-labelledby="extrato-titulo" className="mx-auto w-full max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <h2 id="extrato-titulo" className="text-lg font-semibold">{history ? `Movimentações de ${history.year}` : "Movimentações do mês"}</h2>
        <div className="flex flex-wrap items-center gap-2">
          {releasedFeature("FLX-11") && releasedFeature("FLX-09") && releasedFeature("FLX-06") &&
            <Button asChild variant="outline" className="min-h-11">
              <Link href={`/extrato/importar?mes=${month}&formato=ofx`} prefetch={false}>
                <FileUp aria-hidden="true" /> Importar OFX <FeatureBadge feature="FLX-11" />
              </Link>
            </Button>}
          {releasedFeature("FLX-09") && releasedFeature("FLX-06") && <Button asChild variant="outline" className="min-h-11">
            <Link href={`/extrato/importar?mes=${month}`} prefetch={false}>
              <FileUp aria-hidden="true" /> Importar CSV <FeatureBadge feature="FLX-09" />
            </Link>
          </Button>}
          <Button asChild size="sm" className="hidden h-10 px-4 md:inline-flex">
            <Link href={`/lancamentos/novo?mes=${month}`}><Plus aria-hidden="true" /> Novo lançamento</Link>
          </Button>
        </div>
      </div>
      {summary && <ConfirmationSummary summary={summary} hidden={hidden} month={month}
        statement year={history?.year} pendingOnly={filters.conferencia === "pendente"} />}
      <StatementFilters review={Boolean(review)} month={month} currentYear={Number(today.slice(0, 4))} history={history} filters={filters}
        categories={data.categories} types={data.types} />
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-sm text-muted-foreground" role="status">
          {occurrences.length === 1 ? "1 movimentação" : `${occurrences.length} movimentações`}
        </p>
        {releasedFeature("FLX-05") && <StatementExport key={statementHref(month, filters, history?.year)}
          owner={workspace.user.id} period={history ? String(history.year) : month} hidden={hidden}
          rows={occurrences} categories={data.categories} types={data.types} />}
      </div>
      {requested && !focusId && <Alert><AlertDescription>O lançamento não está mais disponível nesta consulta.</AlertDescription></Alert>}
      <StatementEntries key={statementHref(month, filters, history?.year) + (requested ?? "")} occurrences={occurrences} focusId={focusId}
        series={data.entries.filter(({ id }) => visibleIds.has(id))} categories={data.categories} types={data.types}
        filtered={!!filters.conferencia} reviewOwner={review ? workspace.user.id : undefined}
        confirmed={summary?.confirmed} emptyMessage={emptyMessage} />
    </section>
  </PageReveal>;
}
