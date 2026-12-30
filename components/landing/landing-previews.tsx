import { Briefcase, CalendarClock, EyeOff, Lock, Moon, Repeat, ShoppingBasket, Sun, Wallet } from "lucide-react";
import { FlowMark } from "@/components/personal/flow-mark";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { accentPresets } from "@/lib/personal/appearance";
import { DrawnPath, FloatingCard, Lift, RevealGroup, RevealItem } from "./landing-motion";
import styles from "./landing.module.css";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn(styles.wordmark, className)}>
      <FlowMark />
      Fluxo
    </span>
  );
}

export function SummaryPreview({ titleClassName }: { titleClassName: string }) {
  return (
    <figure className="mx-auto w-full max-w-sm lg:mr-0">
      <FloatingCard>
        <Card className={cn(styles.passCard, "gap-6 rounded-[1.75rem] border-white/40 py-6 text-[#10241c]")}>
          <CardHeader className="grid-cols-[minmax(0,1fr)_auto] items-center">
            <div>
              <Wordmark className="text-base" />
              <p className="mt-1 text-xs font-medium text-[#3c5446]">Resumo mensal</p>
            </div>
            <Badge variant="outline" className="border-[#10241c]/20 text-[#10241c]">Dezembro</Badge>
          </CardHeader>
          <CardContent className="grid gap-5">
            <div>
              <p className="text-xs font-medium text-[#3c5446]">Saldo do mês</p>
              <p className={cn(titleClassName, "text-[2.1rem] leading-none font-medium tracking-tight")}>R$ 1.860,00</p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs text-[#3c5446]">Receitas</dt><dd className="font-semibold">R$ 5.200,00</dd></div>
              <div><dt className="text-xs text-[#3c5446]">Despesas</dt><dd className="font-semibold">R$ 3.340,00</dd></div>
            </dl>
          </CardContent>
        </Card>
      </FloatingCard>
      <figcaption className="mt-5 text-center text-xs text-white/70">Exemplo com valores ilustrativos</figcaption>
    </figure>
  );
}

const months = ["Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const balanceLine = "M20 72 L68 58 L116 82 L164 47 L212 66 L260 16";

export function BalanceChartPreview() {
  return (
    <Card className={cn(styles.floating, "gap-4 rounded-3xl border-[#e3e9e4] py-5")}>
      <CardHeader className="grid-cols-[minmax(0,1fr)_auto] items-start px-5">
        <div>
          <p className="text-xs text-muted-foreground">Saldo em dezembro</p>
          <CardTitle className="mt-1 text-2xl font-semibold tracking-tight">R$ 1.860,00</CardTitle>
        </div>
        <Badge variant="secondary">6 meses</Badge>
      </CardHeader>
      <CardContent className="px-5">
        <svg viewBox="0 0 280 110" className="h-auto w-full" aria-hidden="true">
          {[20, 50, 80].map((y) => <line key={y} x1="10" x2="270" y1={y} y2={y} stroke="#e3e9e4" strokeDasharray="3 5" />)}
          <path d={`${balanceLine} L260 100 L20 100 Z`} fill="url(#balance-fill)" />
          <DrawnPath d={balanceLine} className="fill-none stroke-[#4d7c0f] [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2.5]" />
          <circle cx="260" cy="16" r="5" fill="#a3e635" stroke="#10241c" strokeWidth="2" />
          <defs>
            <linearGradient id="balance-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#a3e635" stopOpacity="0.35" />
              <stop offset="1" stopColor="#a3e635" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
        <ul className="mt-2 grid grid-cols-6 text-center text-[0.7rem] text-muted-foreground" aria-hidden="true">
          {months.map((month) => <li key={month} className={month === "Dez" ? "font-semibold text-foreground" : undefined}>{month}</li>)}
        </ul>
      </CardContent>
    </Card>
  );
}

const upcoming = [
  { title: "Salário", detail: "Receita recorrente", amount: "+ R$ 5.200,00", badge: "Todo mês", income: true },
  { title: "Aluguel", detail: "Despesa recorrente", amount: "− R$ 1.800,00", badge: "Todo mês", income: false },
  { title: "Notebook", detail: "Despesa parcelada", amount: "− R$ 420,00", badge: "3 de 10", income: false },
];

export function UpcomingEntriesPreview() {
  return (
    <Card className={cn(styles.floating, "gap-3 rounded-3xl border-[#e3e9e4] py-5")}>
      <CardHeader className="grid-cols-[minmax(0,1fr)_auto] items-center px-5">
        <CardTitle className="text-sm font-semibold">Lançamentos de dezembro</CardTitle>
        <span className="text-xs text-muted-foreground">Extrato</span>
      </CardHeader>
      <CardContent className="px-3">
        <ul className="grid gap-2">
          {upcoming.map((entry) => (
            <li key={entry.title} className="flex items-center justify-between gap-3 rounded-2xl bg-secondary/60 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-medium">{entry.title}</p>
                <p className="text-xs text-muted-foreground">{entry.detail}</p>
              </div>
              <div className="grid justify-items-end gap-1">
                <span className={cn("text-sm font-semibold tabular-nums", entry.income ? "text-[#166534]" : "text-[#9f1239]")}>{entry.amount}</span>
                <Badge variant="outline" className="bg-card text-[0.65rem]">{entry.badge}</Badge>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export function SeriesPreview() {
  return (
    <div className="relative h-52" aria-hidden="true">
      <Card className={cn(styles.greenCard, "absolute bottom-[-1.5rem] left-0 w-[min(15rem,85%)] gap-3 rounded-3xl border-0 py-5 text-white shadow-lg")}>
        <CardHeader className="px-5"><Repeat className="size-5" /><CardTitle className="text-sm">Internet</CardTitle></CardHeader>
        <CardContent className="px-5 text-sm"><p className="text-lg font-semibold">R$ 120,00</p><p className="text-white/85">Todo mês, sem data final</p></CardContent>
      </Card>
      <Card className={cn(styles.passCard, "absolute top-0 right-[-1rem] w-[min(16rem,85%)] gap-3 rounded-3xl border-white/60 py-5 text-[#10241c] sm:right-4")}>
        <CardHeader className="px-5"><CalendarClock className="size-5" /><CardTitle className="text-sm">Notebook</CardTitle></CardHeader>
        <CardContent className="px-5 text-sm"><p className="text-lg font-semibold">R$ 420,00</p><p className="text-[#3c5446]">Parcela 3 de 10</p></CardContent>
      </Card>
    </div>
  );
}

const categories = [
  { icon: Briefcase, name: "Freelance", type: "Receita", amount: "R$ 1.500,00", tone: "bg-[#dcfce7] text-[#166534]" },
  { icon: Wallet, name: "Salário", type: "Receita", amount: "R$ 4.000,00", tone: "bg-[#ede9fe] text-[#5b21b6]" },
  { icon: ShoppingBasket, name: "Mercado", type: "Despesa", amount: "R$ 850,00", tone: "bg-[#ffe4e6] text-[#9f1239]" },
];

export function CategoriesPreview() {
  return (
    <RevealGroup className="grid items-start gap-3 pt-2 pb-6 @sm:grid-cols-3">
      {categories.map(({ icon: Icon, name, type, amount, tone }, index) => (
        <RevealItem key={name} className={cn("min-w-0", index === 1 && "@sm:mt-8", index === 2 && "@sm:mt-16")}>
          <Lift>
            <Card className={cn(styles.floating, "gap-3 rounded-2xl border-[#e3e9e4] py-4")}>
              <CardContent className="grid grid-cols-[auto_1fr_auto] items-center gap-2 px-3 @sm:grid-cols-1 @sm:gap-3">
                <span className={cn("grid size-10 place-items-center rounded-xl", tone)} aria-hidden="true"><Icon className="size-5" /></span>
                <div>
                  <p className="text-sm font-semibold">{name}</p>
                  <p className="text-xs text-muted-foreground">{type}</p>
                </div>
                <p className="text-sm font-semibold tabular-nums @md:text-base">{amount}</p>
              </CardContent>
            </Card>
          </Lift>
        </RevealItem>
      ))}
    </RevealGroup>
  );
}

export function PrivacyTile() {
  return (
    <Card className="w-full gap-3 rounded-3xl border-0 bg-[#123c2c] py-6 text-white sm:w-64">
      <CardHeader className="px-6">
        <span className="grid size-10 place-items-center rounded-full bg-[#a3e635] text-[#10241c]" aria-hidden="true"><Lock className="size-5" /></span>
        <CardTitle className="mt-2 text-lg">Espaço privado</CardTitle>
      </CardHeader>
      <CardContent className="px-6 text-sm text-white/80">Cada conta acessa somente os próprios dados.</CardContent>
    </Card>
  );
}

export function AppearancePreview() {
  return (
    <Card className="w-full max-w-xs gap-5 rounded-[1.75rem] border-[#2b4337] bg-[#131f1a] py-6 text-[#edf6ef] shadow-2xl" aria-hidden="true">
      <CardHeader className="grid-cols-[minmax(0,1fr)_auto] items-center px-5">
        <CardTitle className="text-sm">Aparência</CardTitle>
        <span className="flex gap-1 rounded-full bg-white/10 p-1">
          <span className="grid size-7 place-items-center rounded-full text-white/70"><Sun className="size-4" /></span>
          <span className="grid size-7 place-items-center rounded-full bg-[#a3e635] text-[#10241c]"><Moon className="size-4" /></span>
        </span>
      </CardHeader>
      <CardContent className="grid gap-5 px-5">
        <div className="flex flex-wrap gap-2.5">
          {accentPresets.map(({ value }, index) => (
            <span key={value} className={cn("size-7 rounded-full", index === 0 && "ring-2 ring-white ring-offset-2 ring-offset-[#131f1a]")}
              style={{ backgroundColor: value }} />
          ))}
        </div>
        <div className="grid gap-2">
          <span className="flex justify-between text-xs text-white/75"><span>Transparência dos cards</span><span>85%</span></span>
          <span className="h-1.5 rounded-full bg-white/15"><span className="block h-full w-[85%] rounded-full bg-[#a3e635]" /></span>
        </div>
        <div className="flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3">
          <span><span className="block text-xs text-white/75">Saldo do mês</span><span className="text-lg font-semibold tracking-widest">R$ ••••</span></span>
          <EyeOff className="size-5 text-[#a3e635]" />
        </div>
      </CardContent>
    </Card>
  );
}
