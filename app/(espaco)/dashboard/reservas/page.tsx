import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronDown, CircleCheck, PiggyBank } from "lucide-react";
import { FeatureBadge } from "@/components/feature-badge";
import { ForecastPage } from "@/components/personal/forecast-page";
import { FinancialAmount } from "@/components/personal/period-entries";
import { MonthSwitcher } from "@/components/personal/period-navigation";
import { GoalEditor, MovementEditor, RemoveReserveItem } from "@/components/personal/reserve-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import { releasedFeature } from "@/lib/beta/model";
import { dashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
import { personalWorkspace } from "@/lib/personal/data";
import { currentFinancialDate, formatCompetence, selectedMonth } from "@/lib/personal/period";
import { readReserves } from "@/lib/personal/reserve-data";
import { reserveProgress, type ReserveGoal, type ReserveMovement } from "@/lib/personal/reserves";

const path = "/dashboard/reservas";

function GoalCard({ goal, month, owner, hidden, future }: {
  goal: ReserveGoal & { movements: ReserveMovement[] }; month: string; owner: string; hidden: boolean; future: boolean;
}) {
  const { saved, deposits, withdrawals, records, remaining, percent } =
    reserveProgress(goal.target_cents, goal.movements, month);
  const months = [...new Set(goal.movements.map(item => item.month.slice(0, 7)))];
  const period = formatCompetence(month);
  return <Card aria-labelledby={goal.id} className="goal-surface min-w-0">
    <CardHeader>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={goal.id} className="text-lg font-semibold wrap-anywhere">{goal.name}</h2>
        {!hidden && remaining === 0 && <Badge><CircleCheck aria-hidden="true" />Meta atingida</Badge>}
      </div>
      <p className="text-sm text-muted-foreground">Guardado até {period}</p>
      <p className="flex flex-wrap items-baseline gap-x-2 tabular-nums wrap-anywhere">
        <strong className="text-2xl"><FinancialAmount cents={saved} hidden={hidden} /></strong>
        <span className="text-sm text-muted-foreground">de <FinancialAmount cents={goal.target_cents} hidden={hidden} /></span>
      </p>
      {!hidden && <>
        <Progress aria-label={"Progresso de " + goal.name} value={percent} />
        <div className="flex flex-wrap justify-between gap-2 text-sm tabular-nums">
          <span>{percent}%</span>
          {remaining > 0 && <span>Faltam <FinancialAmount cents={remaining} /></span>}
        </div>
      </>}
    </CardHeader>
    <CardContent className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-3 border-y py-3 text-sm">
        <div><dt className="text-muted-foreground">Aportes do mês</dt>
          <dd className="font-medium tabular-nums wrap-anywhere"><FinancialAmount cents={deposits} hidden={hidden} /></dd></div>
        <div><dt className="text-muted-foreground">Retiradas do mês</dt>
          <dd className="font-medium tabular-nums wrap-anywhere"><FinancialAmount cents={withdrawals} hidden={hidden} /></dd></div>
      </dl>
      {!records.length && <p className="text-sm text-muted-foreground">Nenhuma movimentação em {period}.</p>}
      <div className="flex flex-wrap items-start gap-2">
        {!future && <MovementEditor owner={owner} goal={goal.id} month={month} initialId={crypto.randomUUID()} />}
        {!hidden && <GoalEditor owner={owner} goal={goal} initialId={goal.id} />}
      </div>
      <Collapsible className="group">
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="min-h-11 w-full justify-between">
            {months.length ? "Histórico da reserva" : "Gerenciar meta"}
            <ChevronDown aria-hidden="true" className="group-data-[state=open]:rotate-180" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="flex flex-col gap-3 pt-2">
          {months.length === 0 ? <RemoveReserveItem owner={owner} goal={goal.id}
            description={`Excluir a meta “${goal.name}”? Esta ação é permanente.`} /> : <>
            <p className="text-sm text-muted-foreground">Meses com registros</p>
            <div className="flex flex-wrap gap-2">
              {months.map(value => <Button key={value} asChild variant={month === value ? "secondary" : "outline"}>
                <Link href={`${path}?mes=${value}#${goal.id}`} aria-current={month === value ? "page" : undefined}>
                  {formatCompetence(value)}
                </Link>
              </Button>)}
            </div>
            <h3 className="font-medium first-letter:uppercase">{period}</h3>
            <ul className="divide-y">
              {records.map(record => {
                const label = record.change_cents > 0 ? "Aporte" : "Retirada";
                const cents = Math.abs(record.change_cents);
                return <li key={record.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>{label} · <FinancialAmount cents={cents} hidden={hidden} /></span>
                  <RemoveReserveItem owner={owner} goal={goal.id} record={record.id}
                    description={`Remover o registro de ${label.toLowerCase()} ${hidden ? "" : "de " + (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) + " "}em ${period} de “${goal.name}”? O acumulado será recalculado.`} />
                </li>;
              })}
            </ul>
          </>}
        </CollapsibleContent>
      </Collapsible>
    </CardContent>
  </Card>;
}

export default async function ReservesPage({ searchParams }: PageProps<"/dashboard/reservas">) {
  const workspace = await personalWorkspace();
  const feature = releasedFeature("FLX-13");
  if (!feature) redirect("/dashboard");
  const today = currentFinancialDate();
  const month = selectedMonth((await searchParams).mes, today);
  const current = today.slice(0, 7);
  const [goals, hidden] = await Promise.all([readReserves(workspace), dashboardValuesHidden(workspace.user.id)]);
  const owner = workspace.user.id;

  return <ForecastPage month={month} feature={feature.id}>
    <header className="forecast-intro flex flex-col items-start gap-3">
      <h1 className="text-2xl font-semibold">{feature.title} <FeatureBadge feature={feature.id} /></h1>
      <MonthSwitcher month={month} path={path} />
      <p className="text-sm text-muted-foreground">Registre o que você já guardou ou retirou. Esses registros manuais não movimentam sua conta bancária nem alteram o saldo do Extrato.</p>
      {hidden && <p className="text-sm">Valores e progresso ocultos. <Link className="underline" href={`/dashboard?mes=${month}`}>Exibir valores na visão geral</Link></p>}
      {month > current && <p className="text-sm">Para registrar um aporte ou uma retirada, escolha um mês passado ou <Link className="underline" href={`${path}?mes=${current}`}>volte ao mês atual</Link>.</p>}
    </header>
    <Card className="goal-create">
      {!goals.length && <CardHeader>
        <PiggyBank aria-hidden="true" className="size-7 text-primary" />
        <h2 className="text-lg font-semibold">Crie sua primeira meta</h2>
        <CardDescription>Escolha o que quer alcançar e quanto precisa guardar. Depois, registre o primeiro aporte no mês em que guardou o dinheiro.</CardDescription>
      </CardHeader>}
      <CardContent>
        <GoalEditor key={owner} owner={owner} initialId={crypto.randomUUID()} empty={!goals.length} />
      </CardContent>
    </Card>
    {goals.map(goal => <GoalCard key={owner + goal.id + month} owner={owner} goal={goal}
      month={month} hidden={hidden} future={month > current} />)}
  </ForecastPage>;
}
