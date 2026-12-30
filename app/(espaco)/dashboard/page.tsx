import Link from "next/link";
import { PiggyBank, CalendarCheck, CalendarDays, ChartNoAxesCombined, Eye, EyeOff } from "lucide-react";
import { FeatureBadge } from "@/components/feature-badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { CashFlowChart, ExpensesDonut } from "@/components/personal/dashboard-charts";
import {
  dashboardCard, ExpensesBySchedule, HiddenValuesNotice, IndicatorCard, MobileSummary, RecentEntries, RecentEntriesActions,
  SectionHeading,
} from "@/components/personal/dashboard-overview";
import { DashboardRail } from "@/components/personal/dashboard-rail";
import { PageReveal } from "@/components/personal/page-content";
import { PendingButton } from "@/components/personal/pending-button";
import { MonthSwitcher } from "@/components/personal/period-navigation";
import { readAccountProfile } from "@/lib/auth/profile";
import { releasedFeature } from "@/lib/beta/model";
import { dashboardValuesHidden, setDashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
import { ConfirmationSummary } from "@/components/personal/confirmation-summary";
import { confirmationSummary } from "@/lib/personal/statement";
import { personalWorkspace, readConfirmations, readFinancialData } from "@/lib/personal/data";
import {
  currentHourInBrazil, dashboardPeriod, expensesByCategory, expensesBySchedule, greeting, monthHeadline, monthlyHistory,
} from "@/lib/personal/overview";
import { currentFinancialDate, formatCompetence, monthAtOffset, monthlySummary, selectedMonth } from "@/lib/personal/period";

const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const workspace = await personalWorkspace();
  const month = selectedMonth((await searchParams).mes, currentFinancialDate());
  const nextMonth = monthAtOffset(month, 1);
  // Series changes up to the next month feed the forecast; each month only applies the changes due by then.
  const review = releasedFeature("FLX-06");
  const [data, hidden, confirmations] = await Promise.all([
    readFinancialData(workspace, dashboardPeriod(month)), dashboardValuesHidden(workspace.user.id),
    review && readConfirmations(workspace, month, month),
  ]);
  const { income, expense, balance, occurrences } = monthlySummary(data.entries, month, data.adjustments);
  const forecast = monthlySummary(data.entries, nextMonth, data.adjustments).balance;
  const history = monthlyHistory(data.entries, data.adjustments, month);
  const previousMonth = monthAtOffset(month, -1);
  const previous = history.find((item) => item.month === previousMonth) ?? { income: 0, expense: 0, balance: 0 };
  const categories = expensesByCategory(occurrences, data.categories);
  const statement = `/extrato?mes=${month}`;
  const competence = formatCompetence(month);
  const toggleHidden = setDashboardValuesHidden.bind(null, !hidden);
  const closing = releasedFeature("FLX-07") && review;
  const commitments = releasedFeature("FLX-02");
  const projection = releasedFeature("FLX-03");
  const reserves = releasedFeature("FLX-13");

  return <PageReveal>
    <div className="xl:grid xl:grid-cols-[3rem_minmax(0,1fr)] xl:gap-6">
      <DashboardRail />
      <div className="space-y-4 sm:space-y-6">
        <h1 className="px-1 text-3xl font-medium tracking-tight max-md:sr-only sm:text-4xl">Visão geral</h1>
        <section aria-labelledby="saudacao" className="flex flex-wrap items-end justify-between gap-4 px-1">
          <div className="min-w-0">
            <p id="saudacao" className="text-sm text-muted-foreground sm:text-base">
              {greeting(currentHourInBrazil(), readAccountProfile(workspace.user).name)} <span aria-hidden="true">👋</span>
            </p>
            <p className="mt-1 max-w-xl text-2xl leading-tight font-medium tracking-tight text-balance sm:text-[1.75rem]">
              {monthHeadline({ balance, entries: occurrences.length, monthName: monthName.format(new Date(month + "-01")), hidden })}
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <MonthSwitcher month={month} path="/dashboard" />
            <form action={toggleHidden} className="hidden md:block">
              <PendingButton variant="outline" className="h-12 bg-card/90 px-4 shadow-sm" pendingLabel={hidden ? "Exibindo…" : "Ocultando…"}>
                {hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
                {hidden ? "Exibir valores" : "Ocultar valores"}
              </PendingButton>
            </form>
          </div>
        </section>

        <MobileSummary month={month} balance={balance} income={income} expense={expense} forecast={forecast}
          previous={previous} previousMonth={previousMonth} nextMonth={nextMonth} hidden={hidden} toggleHidden={toggleHidden} />

        <div id="indicadores" className="hidden scroll-mt-6 grid-cols-1 gap-4 md:grid md:grid-cols-2 xl:grid-cols-4">
          <IndicatorCard label="Saldo do mês" kind="balance" cents={balance} previous={previous.balance} previousMonth={previousMonth}
            href={statement} linkLabel="Ver o extrato do mês" hidden={hidden} />
          <IndicatorCard label="Receitas" kind="income" cents={income} previous={previous.income} previousMonth={previousMonth}
            href={`${statement}&natureza=income`} linkLabel="Ver as receitas no extrato" hidden={hidden} />
          <IndicatorCard label="Despesas" kind="expense" cents={expense} previous={previous.expense} previousMonth={previousMonth}
            href={`${statement}&natureza=expense`} linkLabel="Ver as despesas no extrato" hidden={hidden} />
          <IndicatorCard label="Saldo previsto" detail={`Em ${formatCompetence(nextMonth)}`} kind="balance" cents={forecast}
            previous={balance} previousMonth={month} href={`/dashboard?mes=${nextMonth}`}
            linkLabel={`Abrir o resumo de ${formatCompetence(nextMonth)}`} hidden={hidden} />
        </div>

        {confirmations && <ConfirmationSummary summary={confirmationSummary(occurrences, confirmations)}
          hidden={hidden} month={month} />}

        {(closing || commitments || projection || reserves) && <div className="flex flex-wrap justify-end gap-2">
          {reserves && <Button asChild variant="outline" className="h-11 w-full bg-card/90 sm:w-auto">
            <Link href={`/dashboard/reservas?mes=${month}`} prefetch={false}>
              <PiggyBank aria-hidden="true" />{reserves.title} <FeatureBadge feature={reserves.id} />
            </Link>
          </Button>}
          {closing && <Button asChild variant="outline" className="h-11 w-full bg-card/90 sm:w-auto">
            <Link href={`/dashboard/fechamento?mes=${month}`} prefetch={false}>
              <CalendarCheck aria-hidden="true" />Resumo de fechamento <FeatureBadge feature="FLX-07" />
            </Link>
          </Button>}
          {commitments && <Button asChild variant="outline" className="h-11 w-full bg-card/90 sm:w-auto">
            <Link href="/dashboard/compromissos" prefetch={false}>
              <CalendarDays aria-hidden="true" />{commitments.title} <FeatureBadge feature={commitments.id} />
            </Link>
          </Button>}
          {projection && <Button asChild variant="outline" className="h-11 w-full bg-card/90 sm:w-auto">
            <Link href="/dashboard/projecao" prefetch={false}>
              <ChartNoAxesCombined aria-hidden="true" />{projection.title} <FeatureBadge feature={projection.id} />
            </Link>
          </Button>}
        </div>}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <Card id="fluxo" className={`${dashboardCard} scroll-mt-6`} role="region" aria-labelledby="fluxo-titulo">
            <CardHeader className="px-5">
              <SectionHeading id="fluxo-titulo">Fluxo dos últimos meses</SectionHeading>
              <CardDescription>Até {competence}, com recorrências e parcelas previstas.</CardDescription>
            </CardHeader>
            <CardContent className="px-5">
              {hidden ? <HiddenValuesNotice /> : <CashFlowChart history={history} month={month} />}
            </CardContent>
          </Card>
          <Card id="categorias" className={`${dashboardCard} scroll-mt-6`} role="region" aria-labelledby="categorias-titulo">
            <CardHeader className="px-5">
              <SectionHeading id="categorias-titulo">Despesas por categoria</SectionHeading>
              <CardAction><Badge variant="outline" className="h-9 rounded-full px-4 text-sm capitalize">
                {monthName.format(new Date(month + "-01"))}
              </Badge></CardAction>
            </CardHeader>
            <CardContent className="px-5">
              {hidden ? <HiddenValuesNotice /> : categories.length ? <ExpensesDonut slices={categories} />
                : <Alert><AlertDescription>Nenhuma despesa neste mês.</AlertDescription></Alert>}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <Card id="modalidades" className={`${dashboardCard} scroll-mt-6`} role="region" aria-labelledby="modalidades-titulo">
            <CardHeader className="px-5">
              <SectionHeading id="modalidades-titulo">Despesas por modalidade</SectionHeading>
              <CardDescription>Participação no total de despesas do mês.</CardDescription>
            </CardHeader>
            <CardContent className="px-5"><ExpensesBySchedule items={expensesBySchedule(occurrences)} hidden={hidden} /></CardContent>
          </Card>
          <Card id="ultimos" className={`${dashboardCard} scroll-mt-6`} role="region" aria-labelledby="ultimos-titulo">
            <CardHeader className="flex flex-wrap items-center justify-between gap-3 px-5">
              <SectionHeading id="ultimos-titulo">Últimos lançamentos</SectionHeading>
              <RecentEntriesActions month={month} />
            </CardHeader>
            <CardContent className="px-3">
              <RecentEntries entries={occurrences.slice(0, 5)} categories={data.categories} types={data.types} hidden={hidden} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  </PageReveal>;
}
