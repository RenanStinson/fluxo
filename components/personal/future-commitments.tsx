import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { FeatureBadge } from "@/components/feature-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { commitmentWindow, futureCommitments, horizons } from "@/lib/personal/commitments";
import { dashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
import { readCommitments, type WorkspaceContext } from "@/lib/personal/data";
import { currentFinancialDate, formatCompetence } from "@/lib/personal/period";
import { statementHref } from "@/lib/personal/statement";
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

  return <section className="mx-auto max-w-2xl space-y-4" aria-labelledby="compromissos">
    <header className="space-y-2 px-1">
      <h1 id="compromissos" className="text-2xl font-semibold">{title} <FeatureBadge feature="FLX-02" /></h1>
      <p className="text-sm text-muted-foreground">A previsão começa em {formatCompetence(months[0])} e inclui apenas despesas recorrentes e parcelas. Abra um item para conferir os detalhes no Extrato.</p>
      {hidden && <p className="text-sm">Valores ocultos. Para exibi-los, use o Dashboard.</p>}
      <nav className="flex flex-wrap gap-2 pt-1" aria-label="Período da previsão">
        {horizons.map(value => <Button asChild key={value} variant={horizon === value ? "default" : "outline"}>
          <Link href={`/dashboard/compromissos?meses=${value}`} prefetch={false}
            aria-current={horizon === value ? "page" : undefined}>{value} meses</Link>
        </Button>)}
      </nav>
      <Button asChild variant="link" className="px-0"><a href="#comentarios">Comentar sobre a previsão</a></Button>
    </header>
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
            <Link href={statementHref(month) + "&ocorrencia=" + item.id} prefetch={false}
              className="flex flex-wrap items-center gap-2 rounded-md py-3 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
              <span className="min-w-0 flex-1 basis-44">
                <span className="sr-only">Abrir no Extrato em {formatCompetence(month)}. </span>
                <span className="block wrap-anywhere font-medium">{item.description}</span>
                <span className="block text-xs text-muted-foreground">
                  {item.installment ? `Parcela ${item.installment} de ${item.count}` : "Recorrente mensal"}
                  {item.finalMonth && ` · Última em ${formatCompetence(item.finalMonth)}`}
                </span>
              </span>
              <span className="ml-auto tabular-nums"><FinancialAmount cents={item.cents} hidden={hidden} /></span>
              <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
            </Link>
          </li>)}</ul>}
      </CardContent>
    </Card>)}
  </section>;
}
