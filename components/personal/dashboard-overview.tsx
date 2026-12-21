import Link from "next/link";
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, CalendarClock, CircleDot, Eye, EyeOff, Minus, Plus, Repeat, TrendingDown, TrendingUp,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Category, NamedItem } from "@/lib/personal/model";
import { monthChange, type expensesBySchedule } from "@/lib/personal/overview";
import type { Occurrence } from "@/lib/personal/period";
import { CategoryMark } from "./category-mark";
import { PendingButton } from "./pending-button";
import { FinancialAmount } from "./period-entries";

const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

export const dashboardCard = "gap-5 rounded-3xl py-5";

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
  const Icon = trend === "up" ? TrendingUp : TrendingDown;
  return <p className={`flex items-center gap-1.5 text-sm ${className ?? (favorable ? "text-positive" : "text-negative")}`}>
    <Icon aria-hidden="true" className="size-4 shrink-0" />
    {currency.format(Math.abs(difference) / 100)} {trend === "up" ? "a mais" : "a menos"} que em {name}
  </p>;
}

/** Mobile opening: the month balance on a highlighted card, then income, expenses and the forecast in small tiles. */
export function MobileSummary({ month, balance, income, expense, forecast, previous, previousMonth, nextMonth, hidden, toggleHidden }: {
  month: string; balance: number; income: number; expense: number; forecast: number;
  previous: { balance: number }; previousMonth: string; nextMonth: string; hidden: boolean;
  toggleHidden: (form: FormData) => Promise<void>;
}) {
  const tiles = [
    { label: "Receitas", cents: income, icon: ArrowDownLeft, tone: "bg-positive/12 text-positive", href: `/extrato?mes=${month}&natureza=income` },
    { label: "Despesas", cents: expense, icon: ArrowUpRight, tone: "bg-negative/12 text-negative", href: `/extrato?mes=${month}&natureza=expense` },
    { label: "Previsto", cents: forecast, icon: CalendarClock, tone: "bg-secondary text-highlight", href: `/dashboard?mes=${nextMonth}` },
  ];
  return <section aria-labelledby="saldo-destaque" className="space-y-3 md:hidden">
    <div className="hero-balance relative overflow-hidden rounded-3xl p-5 text-white shadow-lg">
      <div className="flex items-center justify-between gap-3">
        <Badge variant="outline" className="h-9 rounded-full border-white/20 bg-white/10 px-4 text-sm text-white capitalize">
          {monthName.format(new Date(month + "-01"))}
        </Badge>
        <form action={toggleHidden}>
          <PendingButton variant="ghost" size="icon" pendingLabel="" aria-label={hidden ? "Exibir valores" : "Ocultar valores"}
            className="size-11 bg-white/10 text-white hover:bg-white/20 hover:text-white">
            {hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
          </PendingButton>
        </form>
      </div>
      <h2 id="saldo-destaque" className="mt-10 text-sm text-white/80">Saldo do mês</h2>
      <p className="mt-1 text-[clamp(1.75rem,10vw,2.5rem)] leading-none font-medium tracking-tight break-words tabular-nums">
        <FinancialAmount cents={balance} hidden={hidden} />
      </p>
      {!hidden && balance !== 0 && <p className="mt-2 text-sm text-white/80">{balance > 0 ? "Positivo" : "Negativo"}</p>}
      <div className="mt-4 inline-flex rounded-full bg-white/10 px-3 py-1.5">
        <ChangeLine current={balance} previous={previous.balance} previousMonth={previousMonth} kind="balance" hidden={hidden}
          className="text-white" />
      </div>
    </div>
    <ul className="grid grid-cols-3 gap-2">
      {tiles.map(({ label, cents, icon: Icon, tone, href }) => <li key={label}>
        <Link href={href} className="flex h-full flex-col gap-3 rounded-2xl border bg-card/90 p-3 shadow-sm outline-none
          focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <span aria-hidden="true" className={`grid size-9 place-items-center rounded-xl ${tone}`}><Icon className="size-4" /></span>
          <span>
            <span className="block text-xs text-muted-foreground">{label}</span>
            <span className="block text-sm font-semibold break-words tabular-nums"><FinancialAmount cents={cents} hidden={hidden} /></span>
          </span>
        </Link>
      </li>)}
    </ul>
  </section>;
}

export function IndicatorCard({ label, detail, cents, previous, previousMonth, kind, href, linkLabel, hidden }: {
  label: string; detail?: string; cents: number; previous: number; previousMonth: string; kind: "income" | "expense" | "balance";
  href: string; linkLabel: string; hidden: boolean;
}) {
  const id = `indicador-${label.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase()}`;
  const tone = kind !== "balance" || hidden || cents === 0 ? "" : cents > 0 ? "text-positive" : "text-negative";
  return <section className="relative" aria-labelledby={id}>
    <Card className={`${dashboardCard} card-notch @container h-full`}>
      <CardHeader className="pr-16 pl-5">
        <h2 id={id} className="text-sm text-muted-foreground">{label}</h2>
        {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
      </CardHeader>
      <CardContent className="space-y-2 px-5">
        {/* Four cards share a row on wide screens: below 19rem of card width the amount steps down a size. */}
        <p className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-medium tracking-tight tabular-nums @[19rem]:text-3xl ${tone}`}>
          <FinancialAmount cents={cents} hidden={hidden} />
          {tone && <Badge variant="outline" className={`text-xs ${tone}`}>{cents > 0 ? "Positivo" : "Negativo"}</Badge>}
        </p>
        <ChangeLine current={cents} previous={previous} previousMonth={previousMonth} kind={kind} hidden={hidden} />
      </CardContent>
    </Card>
    <Button asChild variant="outline" size="icon" className="absolute top-0 right-0 size-11 bg-card/90 shadow-sm">
      <Link href={href} aria-label={linkLabel}><ArrowUpRight aria-hidden="true" /></Link>
    </Button>
  </section>;
}

export function RecentEntries({ entries, categories, types, hidden }: {
  entries: Occurrence[]; categories: Category[]; types: NamedItem[]; hidden: boolean;
}) {
  if (!entries.length) return <Alert><AlertDescription>Nenhum lançamento para este mês.</AlertDescription></Alert>;
  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  const typeNames = new Map(types.map(({ id, name }) => [id, name]));

  return <ul className="grid gap-1">
    {entries.map((item) => {
      const income = item.direction === "income";
      const category = categoriesById.get(item.category_id ?? "");
      const frequency = item.installment ? `${item.installment} de ${item.installment_count}`
        : item.schedule === "monthly" ? "Todo mês" : "Única";
      const details = [category?.name ?? "Sem categoria", typeNames.get(item.entry_type_id ?? "") ?? "Sem tipo"];
      return <li key={`${item.id}:${item.competence}`}
        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-xl px-2 py-2.5 hover:bg-secondary/50 sm:grid-cols-[auto_minmax(0,1fr)_6.5rem_auto]">
        {category ? <CategoryMark category={category} large />
          : <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full border bg-background text-muted-foreground">
            {income ? <Plus className="size-4" /> : <Minus className="size-4" />}
          </span>}
        <div className="min-w-0">
          <p className="truncate font-medium">{item.description}</p>
          <p className="truncate text-xs text-muted-foreground">{details.join(" · ")}</p>
        </div>
        <p className="hidden text-sm text-muted-foreground sm:block">
          <span className="sr-only">Frequência: </span>{item.installment ? `Parcela ${frequency}` : frequency}
        </p>
        <p className={`shrink-0 text-right font-medium tabular-nums ${hidden ? "" : income ? "text-positive" : "text-negative"}`}>
          <span className="sr-only">{income ? "Receita" : "Despesa"}: </span>
          {!hidden && <span aria-hidden="true">{income ? "+" : "−"}</span>}
          <FinancialAmount cents={item.amount_cents} hidden={hidden} />
        </p>
        <p className="col-start-2 -mt-1 text-xs text-muted-foreground sm:hidden">
          {item.installment ? `Parcela ${frequency}` : frequency}
        </p>
      </li>;
    })}
  </ul>;
}

export function RecentEntriesActions({ month }: { month: string }) {
  return <div className="flex flex-wrap gap-2">
    <Button asChild variant="outline" className="min-h-10 rounded-full">
      <Link href={`/lancamentos/novo?mes=${month}`}><Plus aria-hidden="true" /> Novo lançamento</Link>
    </Button>
    <Button asChild variant="outline" className="min-h-10 rounded-full">
      <Link href={`/extrato?mes=${month}`}>Ver todos <ArrowRight aria-hidden="true" /></Link>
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
    return <Alert><AlertDescription>Nenhuma despesa neste mês.</AlertDescription></Alert>;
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
