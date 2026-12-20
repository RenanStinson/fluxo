import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PageReveal } from "@/components/personal/page-content";
import { PendingButton } from "@/components/personal/pending-button";
import { FinancialAmount, PeriodEntries } from "@/components/personal/period-entries";
import { PeriodNavigation } from "@/components/personal/period-navigation";
import { dashboardValuesHidden, setDashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
import { personalWorkspace, readFinancialData } from "@/lib/personal/data";
import { currentFinancialDate, monthlySummary, selectedMonth } from "@/lib/personal/period";

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const workspace = await personalWorkspace();
  const month = selectedMonth((await searchParams).mes, currentFinancialDate());
  const [data, hidden] = await Promise.all([
    readFinancialData(workspace, month), dashboardValuesHidden(workspace.user.id),
  ]);
  const { income, expense, balance, occurrences } = monthlySummary(data.entries, month, data.adjustments);
  const statement = `/extrato?mes=${month}`;
  const balanceTone = hidden || balance === 0 ? "" : balance > 0 ? "text-positive" : "text-negative";
  const balanceStatus = hidden || balance === 0 ? "" : balance > 0 ? "Positivo" : "Negativo";

  return <PageReveal>
    <Card>
      <CardHeader className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Resumo mensal</h2>
          <form action={setDashboardValuesHidden.bind(null, !hidden)}>
            <PendingButton variant="outline" pendingLabel={hidden ? "Exibindo…" : "Ocultando…"}>
              {hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
              {hidden ? "Exibir valores" : "Ocultar valores"}
            </PendingButton>
          </form>
        </div>
        <PeriodNavigation month={month} path="/dashboard" />
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border bg-background p-4">
            <dt className="text-sm font-medium text-muted-foreground">Saldo do mês</dt>
            <dd className={`mt-1 text-2xl font-semibold tabular-nums ${balanceTone}`}>
              <FinancialAmount cents={balance} hidden={hidden} />
              {balanceStatus && <span className="mt-1 block text-sm font-medium">{balanceStatus}</span>}
            </dd>
          </div>
          <div className="rounded-lg border bg-background p-4">
            <dt className="text-sm font-medium text-muted-foreground">Total de receitas</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums"><FinancialAmount cents={income} hidden={hidden} /></dd>
          </div>
          <div className="rounded-lg border bg-background p-4">
            <dt className="text-sm font-medium text-muted-foreground">Total de despesas</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums"><FinancialAmount cents={expense} hidden={hidden} /></dd>
          </div>
        </dl>
      </CardContent>
    </Card>
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Últimos lançamentos</h2>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={`/lancamentos/novo?mes=${month}`}><Plus aria-hidden="true" /> Novo lançamento</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={statement}>Ver todos <ArrowRight aria-hidden="true" /></Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <PeriodEntries entries={occurrences.slice(0, 5)} categories={data.categories} types={data.types} hidden={hidden} />
      </CardContent>
    </Card>
  </PageReveal>;
}
