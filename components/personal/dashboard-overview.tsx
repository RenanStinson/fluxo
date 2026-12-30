import Link from "next/link";
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, CalendarClock, ChevronRight, CircleDot, EyeOff, Minus, Plus, Repeat, TrendingDown, TrendingUp,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FlowArtwork } from "./flow-mark";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { Category, NamedItem } from "@/lib/personal/model";
import { monthChange, type expensesBySchedule } from "@/lib/personal/overview";
import type { Occurrence } from "@/lib/personal/period";
import { CategoryMark } from "./category-mark";
import { ValueVisibility } from "./value-visibility";
import { statementHref } from "@/lib/personal/statement";
import { FinancialAmount } from "./period-entries";

const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });
const shortMonth = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

export const dashboardCard = "min-w-0 gap-4 py-5 sm:py-6";

export function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return <h2 id={id} className="text-lg font-semibold tracking-tight">{children}</h2>;
}

export function HiddenValuesNotice() {
  return <Alert>
    <EyeOff aria-hidden="true" />
    <AlertDescription>Valores ocultos. Use <strong>Exibir valores</strong> para ver os gráficos.</AlertDescription>
  </Alert>;
}

function ChangeLine({ current, previous, previousMonth, kind, hidden, className }: {
  current: number; previous: number; previousMonth: string; kind: "income" | "expense" | "balance"; hidden: boolean;
  /** Replaces the tone colors, for use on the highlighted balance card. */
  className?: string;
}) {
  if (hidden) return <p className={className ?? "text-sm text-muted-foreground"}>Comparação oculta</p>;
  const name = monthName.format(new Date(previousMonth + "-01"));
  const { difference, trend, favorable } = monthChange(current, previous, kind);
  if (trend === "same") {
    return <p className={`flex items-center gap-1.5 text-sm ${className ?? "text-muted-foreground"}`}>
      <Minus aria-hidden="true" className="size-4" />Igual a {name}
    </p>;
  }
  const short = shortMonth.format(new Date(previousMonth + "-01"));
  const Icon = trend === "up" ? TrendingUp : TrendingDown;
  return <p className={`flex items-center gap-1.5 text-sm ${className ?? (favorable ? "text-positive" : "text-negative")}`}>
    <Icon aria-hidden="true" className="size-4 shrink-0" />
    <span className="hidden lg:inline">{currency.format(Math.abs(difference) / 100)} {trend === "up" ? "a mais" : "a menos"} que em {name}</span>
    <span className="lg:hidden">{trend === "up" ? "+" : "−"} {currency.format(Math.abs(difference) / 100)} <span className="text-white/80">vs. {short}</span></span>
  </p>;
}

export function BalanceSummary({ month, balance, income, expense, forecast, previous, previousMonth, nextMonth, hidden }: {
  month: string; balance: number; income: number; expense: number; forecast: number;
  previous: { income: number; expense: number; balance: number }; previousMonth: string; nextMonth: string; hidden: boolean;
}) {
  const tiles = [
    { label: "Receitas", kind: "income", cents: income, icon: ArrowDownLeft },
    { label: "Despesas", kind: "expense", cents: expense, icon: ArrowUpRight },
  ] as const;
  return <section id="indicadores" aria-labelledby="saldo-destaque" className="balance-sheet @container">
    <FlowArtwork />
    <div className="relative flex h-full flex-col">
      <div className="flex items-center gap-2">
        <h2 id="saldo-destaque" className="font-medium">Saldo do mês</h2>
        <ValueVisibility hidden={hidden} className="size-11 hover:bg-white/15 hover:text-white" />
      </div>
      <Link href={`/extrato?mes=${month}`} className="w-fit max-w-full outline-offset-4" title="Ver o extrato do mês">
        <p className="balance-amount"><span className="sr-only">Ver extrato. Saldo do mês: </span><FinancialAmount cents={balance} hidden={hidden} /></p>
      </Link>
      <div className="balance-comparison flex flex-wrap items-center gap-2">
        {!hidden && balance !== 0 && <span className="balance-state" data-negative={balance < 0}>
          {balance > 0 ? "Positivo" : "Negativo"}
        </span>}
        <ChangeLine current={balance} previous={previous.balance} previousMonth={previousMonth} kind="balance"
          hidden={hidden} className="text-white/90" />
      </div>
      <div className="mt-auto grid grid-cols-2 gap-3 border-t border-white/20 pt-3 sm:pt-5">
        {tiles.map(({ label, cents, icon: Icon, kind }) =>
          <Link key={kind} href={`/extrato?mes=${month}&natureza=${kind}`} className="balance-detail" data-kind={kind}>
            <span className="flex items-center gap-2 text-sm"><Icon aria-hidden="true" />{label}</span>
            <span className="balance-number"><FinancialAmount cents={cents} hidden={hidden} /></span>
            <ChangeLine current={cents} previous={previous[kind]} previousMonth={previousMonth} kind={kind}
              hidden={hidden} className="text-white/80" />
          </Link>)}
      </div>
      <Link className="forecast-link" href={`/dashboard?mes=${nextMonth}`}>
        <CalendarClock aria-hidden="true" className="size-4 shrink-0" />
        <span><span className="hidden sm:inline">Saldo previsto em </span><span className="sm:hidden">Previsão de </span>{monthName.format(new Date(nextMonth + "-01"))}</span>
        <strong><FinancialAmount cents={forecast} hidden={hidden} /></strong>
        <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        <div className="forecast-comparison"><ChangeLine current={forecast} previous={balance} previousMonth={month} kind="balance" className="text-white/85" hidden={hidden} /></div>
      </Link>
    </div>
  </section>;
}

export function RecentEntries({ entries, categories, types, hidden, month }: {
  month: string;
  entries: Occurrence[]; categories: Category[]; types: NamedItem[]; hidden: boolean;
}) {
  if (!entries.length) return <div className="flex flex-col items-start gap-3 px-2 py-4">
    <p className="text-sm text-muted-foreground">Nenhum lançamento para este mês.</p>
    <Button asChild variant="outline" className="min-h-11">
      <Link href={`/lancamentos/novo?mes=${month}`}><Plus aria-hidden="true" />Novo lançamento</Link>
    </Button>
  </div>;
  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  const typeNames = new Map(types.map(({ id, name }) => [id, name]));

  return <ul className="recent-entries grid min-w-0 divide-y divide-border/65">
    {entries.map((item) => {
      const income = item.direction === "income";
      const category = categoriesById.get(item.category_id ?? "");
      const frequency = item.installment ? `${item.installment} de ${item.installment_count}`
        : item.schedule === "monthly" ? "Todo mês" : "Única";
      const type = typeNames.get(item.entry_type_id ?? "");
      return <li key={`${item.id}:${item.competence}`} className="min-w-0">
        <Link href={statementHref(item.competence) + "&ocorrencia=" + item.id} prefetch={false}
          className="recent-entry grid grid-cols-[auto_minmax(0,1fr)_fit-content(42%)] items-center gap-x-3 gap-y-1 px-2 py-3.5
            hover:bg-secondary/50 sm:grid-cols-[auto_minmax(0,1fr)_6.5rem_fit-content(34%)_auto]">
          <span className="sr-only">Ver detalhes de </span>
          {category ? <CategoryMark category={category} large />
            : <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full border bg-background text-muted-foreground">
              {income ? <Plus className="size-4" /> : <Minus className="size-4" />}
            </span>}
          <div className="min-w-0">
            <p className="truncate text-[0.94rem] font-semibold">{item.description}</p>
            <p className="truncate text-[.81rem] text-muted-foreground">
              {category?.name ?? "Sem categoria"}
              <span className={type ? undefined : "max-sm:sr-only"}> · {type ?? "Sem tipo"}</span>
            </p>
          </div>
          <p className="hidden text-sm text-muted-foreground sm:block">
            <span className="sr-only">Frequência: </span>{item.installment ? `Parcela ${frequency}` : frequency}
          </p>
          <p className={`entry-total min-w-0 text-right font-medium tabular-nums wrap-anywhere ${hidden ? "" : income ? "text-positive" : "text-negative"}`}>
            <span className="sr-only">{income ? "Receita" : "Despesa"}: </span>
            {!hidden && <span aria-hidden="true">{income ? "+" : "−"}</span>}
            <FinancialAmount cents={item.amount_cents} hidden={hidden} />
          </p>
          <p className="col-start-2 -mt-1 text-xs text-muted-foreground sm:hidden">
            {item.installment ? `Parcela ${frequency}` : frequency}
          </p>
          <ChevronRight aria-hidden="true" className="size-4 justify-self-end text-muted-foreground" />
        </Link>
      </li>;
    })}
  </ul>;
}

export function RecentEntriesActions({ month }: { month: string }) {
  return <div className="flex flex-wrap gap-2">
    <Button asChild variant="outline" className="min-h-10 rounded-full">
      <Link href={`/extrato?mes=${month}`}>Ver extrato <ArrowRight aria-hidden="true" /></Link>
    </Button>
  </div>;
}

const scheduleDetails = {
  once: { label: "Únicas", icon: CircleDot },
  monthly: { label: "Recorrentes", icon: Repeat },
  installments: { label: "Parceladas", icon: CalendarClock },
} as const;

export function ExpensesBySchedule({ items, hidden }: { items: ReturnType<typeof expensesBySchedule>; hidden: boolean }) {
  if (hidden) return <HiddenValuesNotice />;
  if (items.every(({ cents }) => cents === 0)) {
    return <p className="py-3 text-sm text-muted-foreground">Quando você registrar uma despesa, verá aqui a divisão entre únicas, recorrentes e parceladas.</p>;
  }
  return <ul className="grid gap-6">
    {items.map(({ schedule, cents, share }) => {
      const { label, icon: Icon } = scheduleDetails[schedule];
      const id = `modalidade-${schedule}`;
      return <li key={schedule} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2">
        <span aria-hidden="true" className="row-span-3 grid size-11 place-items-center rounded-full bg-secondary text-highlight">
          <Icon className="size-5" />
        </span>
        <div className="flex items-baseline justify-between gap-3">
          <span id={id} className="text-sm text-muted-foreground">{label}</span>
          <span className="text-sm text-muted-foreground tabular-nums">{percent.format(share)}</span>
        </div>
        <p className="text-xl font-medium tabular-nums">{currency.format(cents / 100)}</p>
        <Progress value={Math.round(share * 100)} aria-labelledby={id} className="h-2.5" />
      </li>;
    })}
  </ul>;
}
