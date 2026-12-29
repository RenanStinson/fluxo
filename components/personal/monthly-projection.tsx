import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { releasedFeature } from "@/lib/beta/model";
import { commitmentWindow, monthlyProjection } from "@/lib/personal/commitments";
import { dashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
import { readSeries, type WorkspaceContext } from "@/lib/personal/data";
import { currentFinancialDate, formatCompetence } from "@/lib/personal/period";
import { PurchaseSimulator } from "./purchase-simulator";
import { ForecastHeader, ForecastItem } from "./forecast";
import { FinancialAmount } from "./period-entries";

export async function MonthlyProjection({ workspace, requested, title }: {
  title: string;
  workspace: WorkspaceContext;
  requested: string | string[] | undefined;
}) {
  const { horizon, months } = commitmentWindow(currentFinancialDate(), requested);
  const to = months.at(-1);
  if (!to) return <p>Não há meses futuros disponíveis no calendário.</p>;
  const [data, hidden] = await Promise.all([
    readSeries(workspace, { from: months[0], to }, "all"),
    dashboardValuesHidden(workspace.user.id),
  ]);
  const { periods, firstDeficit } = monthlyProjection(months, data.entries, data.adjustments);
  const simulator = releasedFeature("FLX-04");
  const empty = periods.every(period => !period.occurrences.length);

  return <div className="space-y-4">
    <ForecastHeader feature="FLX-03" title={title} path="/dashboard/projecao" horizon={horizon} hidden={hidden}>
      A partir de {formatCompetence(months[0])}, cada mês mostra as receitas menos as despesas cadastradas. O saldo de um mês não passa para o seguinte.
    </ForecastHeader>
    {simulator && !hidden && <PurchaseSimulator key={workspace.user.id + horizon + months[0]}
      title={simulator.title} owner={workspace.user.id} balances={periods.map(({ month, balance }) => ({ month, balance }))} />}
    {simulator && hidden && <p className="text-sm text-muted-foreground">
      Para simular uma compra, ative <strong>Exibir valores</strong> no Dashboard.
    </p>}
    {empty ? <p>Nenhum lançamento previsto para este período.</p> : !hidden && (
      firstDeficit ? <p className="rounded-xl border border-destructive/40 bg-card p-4 text-sm">
        <a className="font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
          href={`#mes-${firstDeficit.month}`}>Primeiro saldo negativo em {formatCompetence(firstDeficit.month)}</a>.
        {" "}As despesas superam as receitas em <FinancialAmount cents={-firstDeficit.balance} />.
      </p> : <p className="px-1 text-sm">Nenhum mês com saldo negativo entre os lançamentos cadastrados.</p>
    )}
    {periods.map(({ month, income, expense, balance, occurrences }) => {
      const highlight = !hidden && month === firstDeficit?.month;
      const name = formatCompetence(month);
      return <Card key={month} id={`mes-${month}`} className={`scroll-mt-6 gap-3 ${highlight ? "border-destructive/60" : ""}`}>
        <CardHeader className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="font-semibold first-letter:uppercase"><time dateTime={month}>{name}</time></h2>
          <p className="font-semibold tabular-nums">Saldo <FinancialAmount cents={balance} hidden={hidden} /></p>
        </CardHeader>
        <CardContent className="space-y-3">
          <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div><dt className="text-muted-foreground">Receitas</dt><dd className="tabular-nums"><FinancialAmount cents={income} hidden={hidden} /></dd></div>
            <div><dt className="text-muted-foreground">Despesas</dt><dd className="tabular-nums"><FinancialAmount cents={expense} hidden={hidden} /></dd></div>
          </dl>
          {!occurrences.length ? <p className="text-sm text-muted-foreground">Nenhum lançamento neste mês.</p>
            : <Collapsible key={highlight ? "highlight" : "regular"} defaultOpen={highlight}>
              {!hidden && income === 0 && <p className="mb-2 text-sm">Nenhuma receita prevista neste mês.</p>}
              <CollapsibleTrigger asChild>
                <Button variant="outline" className="group w-full justify-between">
                  <span>Movimentações ({occurrences.length})<span className="sr-only"> em {name}</span></span>
                  <ChevronDown aria-hidden="true" className="transition-transform group-data-[state=open]:rotate-180" />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <ul className="divide-y">{occurrences.map(item => <li key={item.id}>
                  <ForecastItem id={item.id} month={month} description={item.description} cents={item.amount_cents} hidden={hidden}
                    detail={<>
                      {item.direction === "income" ? "Receita" : "Despesa"} · {" "}
                      {item.installment ? `Parcela ${item.installment} de ${item.installment_count}`
                        : item.schedule === "monthly" ? "Recorrente mensal" : "Única"}
                    </>} />
                </li>)}</ul>
              </CollapsibleContent>
            </Collapsible>}
        </CardContent>
      </Card>;
    })}
  </div>;
}
