import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { commitmentWindow, futureCommitments } from "@/lib/personal/commitments";
import { dashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
import { readCommitments, type WorkspaceContext } from "@/lib/personal/data";
import { currentFinancialDate, formatCompetence } from "@/lib/personal/period";
import { ForecastHeader, ForecastItem } from "./forecast";
import { FinancialAmount } from "./period-entries";

export async function FutureCommitments({ workspace, requested, title }: {
  title: string;
  workspace: WorkspaceContext;
  requested: string | string[] | undefined;
}) {
  const { horizon, months } = commitmentWindow(currentFinancialDate(), requested);
  const to = months.at(-1);
  if (!to) return <p>Não há meses futuros disponíveis no calendário.</p>;
  const [data, hidden] = await Promise.all([
    readCommitments(workspace, { from: months[0], to }),
    dashboardValuesHidden(workspace.user.id),
  ]);
  const forecast = futureCommitments(months, data.entries, data.adjustments);

  return <div className="space-y-4">
    <ForecastHeader feature="FLX-02" title={title} path="/dashboard/compromissos" horizon={horizon} hidden={hidden}>
      A previsão começa em {formatCompetence(months[0])} e inclui apenas despesas recorrentes e parcelas. Abra um item para conferir os detalhes no Extrato.
    </ForecastHeader>
    {forecast.map(({ month, total, items }) => <Card key={month} className="gap-2">
      <CardHeader className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-semibold first-letter:uppercase"><time dateTime={month}>{formatCompetence(month)}</time></h2>
        <p className="font-semibold tabular-nums"><span className="sr-only">Total previsto </span>
          <FinancialAmount cents={total} hidden={hidden} />
        </p>
      </CardHeader>
      <CardContent>
        {!items.length ? <p className="text-sm text-muted-foreground">Nenhum compromisso neste mês.</p>
          : <ul className="divide-y">{items.map(item => <li key={item.id}>
            <ForecastItem id={item.id} month={month} description={item.description} cents={item.cents} hidden={hidden}
              detail={<>
                {item.installment ? `Parcela ${item.installment} de ${item.count}` : "Recorrente mensal"}
                {item.finalMonth && ` · Última em ${formatCompetence(item.finalMonth)}`}
              </>} />
          </li>)}</ul>}
      </CardContent>
    </Card>)}
  </div>;
}
