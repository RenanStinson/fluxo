import Link from "next/link";
import { Plus, PiggyBank, CalendarCheck, CalendarDays, ChartNoAxesCombined } from "lucide-react";
import { FeatureBadge } from "@/components/feature-badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { CashFlowChart, ExpensesDonut } from "@/components/personal/dashboard-charts";
import {
  dashboardCard, ExpensesBySchedule, HiddenValuesNotice, BalanceSummary, RecentEntries, RecentEntriesActions,
  SectionHeading,
} from "@/components/personal/dashboard-overview";
import { DashboardRail } from "@/components/personal/dashboard-rail";
import { PageReveal } from "@/components/personal/page-content";
import { MonthSwitcher } from "@/components/personal/period-navigation";
import { readAccountProfile } from "@/lib/auth/profile";
import { releasedFeature } from "@/lib/beta/model";
import { dashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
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
  const competence = formatCompetence(month);
  const closing = releasedFeature("FLX-07") && review;
  const commitments = releasedFeature("FLX-02");
  const projection = releasedFeature("FLX-03");
  const reserves = releasedFeature("FLX-13");

  return <PageReveal>
    <div className="finance-dashboard">
      <DashboardRail />
      <div className="min-w-0">
        <h1 className="sr-only">Visão geral</h1>
        <section aria-labelledby="saudacao" className="dashboard-intro">
          <div className="min-w-0">
            <p id="saudacao" className="text-[1.65rem] leading-tight font-semibold tracking-tight sm:text-[2rem]">
              {greeting(currentHourInBrazil(), readAccountProfile(workspace.user).name)} <span aria-hidden="true" className="text-[.8em]">👋</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">
              {monthHeadline({ balance, entries: occurrences.length, monthName: monthName.format(new Date(month + "-01")), hidden })}
            </p>
          </div>
          <MonthSwitcher month={month} path="/dashboard" />
        </section>

        <div className="summary-grid">
          <BalanceSummary month={month} balance={balance} income={income} expense={expense} forecast={forecast}
            previous={previous} previousMonth={previousMonth} nextMonth={nextMonth} hidden={hidden} />
          {!occurrences.length && <Button asChild className="min-h-12 w-full whitespace-normal md:hidden">
            <Link href={`/lancamentos/novo?mes=${month}`}><Plus aria-hidden="true" />Adicionar lançamento</Link>
          </Button>}
          {(closing || commitments || projection || reserves) && <div className="quick-paths">
            {reserves && <Button asChild variant="outline" className="quick-path">
              <Link href={`/dashboard/reservas?mes=${month}`} prefetch={false}>
                <span className="shortcut-symbol"><PiggyBank aria-hidden="true" /></span>{reserves.title} <FeatureBadge feature={reserves.id} />
              </Link>
            </Button>}
            {closing && <Button asChild variant="outline" className="quick-path">
              <Link href={`/dashboard/fechamento?mes=${month}`} prefetch={false}>
                <span className="shortcut-symbol"><CalendarCheck aria-hidden="true" /></span>Fechamento <FeatureBadge feature="FLX-07" />
              </Link>
            </Button>}
            {commitments && <Button asChild variant="outline" className="quick-path">
              <Link href="/dashboard/compromissos" prefetch={false}>
                <span className="shortcut-symbol"><CalendarDays aria-hidden="true" /></span>{commitments.title} <FeatureBadge feature={commitments.id} />
              </Link>
            </Button>}
            {projection && <Button asChild variant="outline" className="quick-path">
              <Link href="/dashboard/projecao" prefetch={false}>
                <span className="shortcut-symbol"><ChartNoAxesCombined aria-hidden="true" /></span>{projection.title} <FeatureBadge feature={projection.id} />
              </Link>
            </Button>}
          </div>}
          <Card id="fluxo" className={`${dashboardCard} scroll-mt-6`} role="region" aria-labelledby="fluxo-titulo">
            <CardHeader className="px-5 sm:px-6">
              <SectionHeading id="fluxo-titulo">Fluxo de caixa</SectionHeading>
              <CardDescription>Receitas e despesas até {competence}, incluindo previsões.</CardDescription>
            </CardHeader>
            <CardContent className="px-5 sm:px-6">
              {hidden ? <HiddenValuesNotice /> : <CashFlowChart history={history} month={month} />}
            </CardContent>
          </Card>
        </div>

        <div className="details-grid">
          <Card id="ultimos" className={`${dashboardCard} scroll-mt-6`} role="region" aria-labelledby="ultimos-titulo">
            <CardHeader className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6">
              <SectionHeading id="ultimos-titulo">Últimos lançamentos</SectionHeading>
              <RecentEntriesActions month={month} />
            </CardHeader>
            <CardContent className="px-3 sm:px-4">
              <RecentEntries month={month} entries={occurrences.slice(0, 5)} categories={data.categories} types={data.types} hidden={hidden} />
            </CardContent>
          </Card>
          <Card id="categorias" className={`${dashboardCard} scroll-mt-6`} role="region" aria-labelledby="categorias-titulo">
            <CardHeader className="px-5 sm:px-6">
              <SectionHeading id="categorias-titulo">Despesas por categoria</SectionHeading>
              <CardAction><Badge variant="outline" className="h-9 rounded-full px-4 text-sm capitalize">
                {monthName.format(new Date(month + "-01"))}
              </Badge></CardAction>
            </CardHeader>
            <CardContent className="px-5 sm:px-6">
              {hidden ? <HiddenValuesNotice /> : categories.length ? <ExpensesDonut slices={categories} />
                : <Alert><AlertDescription>Nenhuma despesa neste mês.</AlertDescription></Alert>}
            </CardContent>
          </Card>
        </div>

        {confirmations && <ConfirmationSummary summary={confirmationSummary(occurrences, confirmations)}
          hidden={hidden} month={month} />}
        <Card id="modalidades" className={`${dashboardCard} scroll-mt-6`} role="region" aria-labelledby="modalidades-titulo">
          <CardHeader className="px-5 sm:px-6">
            <SectionHeading id="modalidades-titulo">Despesas por modalidade</SectionHeading>
            <CardDescription>Participação no total de despesas do mês.</CardDescription>
          </CardHeader>
          <CardContent className="px-5 sm:px-6"><ExpensesBySchedule items={expensesBySchedule(occurrences)} hidden={hidden} /></CardContent>
        </Card>
      </div>
    </div>
  </PageReveal>;
}
