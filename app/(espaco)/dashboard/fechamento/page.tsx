import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { FeatureBadge } from "@/components/feature-badge";
import { ForecastItem } from "@/components/personal/forecast";
import { ForecastPage } from "@/components/personal/forecast-page";
import { FinancialAmount } from "@/components/personal/period-entries";
import { MonthSwitcher } from "@/components/personal/period-navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { releasedFeature } from "@/lib/beta/model";
import { closingPeriod, monthClosing } from "@/lib/personal/closing";
import { dashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
import { personalWorkspace, readConfirmations, readFinancialData } from "@/lib/personal/data";
import { currentFinancialDate, formatCompetence, selectedMonth } from "@/lib/personal/period";
import { statementHref } from "@/lib/personal/statement";

function StatementRow({ label, href, cents, hidden }: {
  label: string;
  href: string;
  cents: number;
  hidden: boolean;
}) {
  return <Link href={href} prefetch={false}
    className="flex min-h-11 flex-wrap items-center gap-2 rounded-md py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
    <span className="flex-1">{label}</span>
    <span className="font-medium tabular-nums"><FinancialAmount cents={cents} hidden={hidden} /></span>
    <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
  </Link>;
}

export default async function ClosingPage({ searchParams }: PageProps<"/dashboard/fechamento">) {
  const workspace = await personalWorkspace();
  const feature = releasedFeature("FLX-07");
  if (!feature || !releasedFeature("FLX-06")) redirect("/dashboard");

  const month = selectedMonth((await searchParams).mes, currentFinancialDate());
  const [data, confirmations, hidden] = await Promise.all([
    readFinancialData(workspace, closingPeriod(month)),
    readConfirmations(workspace, month, month),
    dashboardValuesHidden(workspace.user.id),
  ]);
  const { balance, confirmed, difference, pending, count, previous, changes, commitments } = monthClosing(month, data, confirmations);
  const period = formatCompetence(month);
  const pendingMessage = pending.count === 1 ? "1 movimentação a conferir" : `${pending.count} movimentações a conferir`;

  return <ForecastPage feature={feature.id} month={month}>
    <header className="flex flex-col items-start gap-3">
      <h1 className="text-2xl font-semibold">{feature.title} <FeatureBadge feature={feature.id} /></h1>
      <MonthSwitcher month={month} path="/dashboard/fechamento" />
      <p className="text-sm text-muted-foreground">Você pode corrigir lançamentos no Extrato e voltar para rever os totais.</p>
      {hidden && <p className="text-sm">Valores ocultos. <Link className="underline" href={`/dashboard?mes=${month}`}>Voltar à visão geral para exibi-los</Link></p>}
    </header>

    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold first-letter:uppercase">{period}</h2>
        <CardDescription>{count === 0 ? "Nenhuma movimentação neste mês." : pending.count === 0 ? "Tudo conferido."
          : pendingMessage}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="divide-y">
          <StatementRow label="Saldo do mês" href={statementHref(month)} cents={balance} hidden={hidden} />
          <StatementRow label="Saldo confirmado" href={statementHref(month, { conferencia: "confirmado" })} cents={confirmed} hidden={hidden} />
          {pending.count > 0 && <>
            <StatementRow label="Diferença a conferir" href={statementHref(month, { conferencia: "pendente" })} cents={difference} hidden={hidden} />
            <StatementRow label="Receitas a conferir" href={statementHref(month, { conferencia: "pendente", natureza: "income" })}
              cents={pending.income} hidden={hidden} />
            <StatementRow label="Despesas a conferir" href={statementHref(month, { conferencia: "pendente", natureza: "expense" })}
              cents={pending.expense} hidden={hidden} />
          </>}
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold">Maiores mudanças nas despesas</h2>
        {previous && <CardDescription>Comparação de {formatCompetence(previous)} com {period}, por categoria.</CardDescription>}
      </CardHeader>
      <CardContent>
        {!previous ? <p>Primeiro mês disponível para consulta.</p>
          : hidden ? <p>Comparação oculta.</p>
          : changes.length === 0 ? <p>Os gastos por categoria ficaram iguais nos dois meses.</p>
          : <ul className="divide-y">
            {changes.map(({ key, name, before, after, difference: delta }) => {
              const filters = { natureza: "expense", categoria: key } as const;
              return <li key={key} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="min-w-0 font-medium wrap-anywhere">{name}</h3>
                  <span className="text-sm tabular-nums">
                    <FinancialAmount cents={Math.abs(delta)} /> {delta > 0 ? "a mais" : "a menos"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-3">
                  {([[previous, before], [month, after]] as const).map(([target, cents]) =>
                    <Button key={target} asChild variant="link" className="h-auto min-h-11 max-w-full px-0 whitespace-normal">
                      <Link href={statementHref(target, filters)} prefetch={false}>
                        <span className="sr-only">Despesas em {name} no Extrato de </span>
                        {formatCompetence(target)} · <FinancialAmount cents={cents} />
                      </Link>
                    </Button>
                  )}
                </div>
              </li>;
            })}
          </ul>}
      </CardContent>
    </Card>

    {commitments && <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold">Compromissos de {formatCompetence(commitments.month)}</h2>
        <CardDescription>Despesas recorrentes e parcelas do mês seguinte.</CardDescription>
      </CardHeader>
      <CardContent>
        {commitments.items.length === 0 ? <p>Nenhum compromisso previsto.</p> : <>
          <ul className="divide-y">{commitments.items.map(item => <li key={item.id}>
            <ForecastItem id={item.id} month={commitments.month} description={item.description} cents={item.cents}
              hidden={hidden} detail={item.installment ? `Parcela ${item.installment} de ${item.count}` : "Recorrente mensal"} />
          </li>)}</ul>
          <p className="flex flex-wrap justify-between gap-2 border-t pt-3 font-medium">
            <span>Total previsto</span> <FinancialAmount cents={commitments.total} hidden={hidden} />
          </p>
        </>}
      </CardContent>
    </Card>}
  </ForecastPage>;
}
