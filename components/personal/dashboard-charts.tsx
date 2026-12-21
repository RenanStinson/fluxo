"use client";

import { useId, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Label, Pie, PieChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Label as FieldLabel } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CategorySlice, MonthTotals } from "@/lib/personal/overview";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const compactCurrency = new Intl.NumberFormat("pt-BR", {
  style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1,
});
const shortMonth = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });
const longMonth = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

const monthLabel = (month: string) => shortMonth.format(new Date(month + "-01")).replace(".", "");
const money = (reais: number) => currency.format(reais);
const ranges = [6, 12] as const;

const flowConfig = {
  income: { label: "Receitas", color: "var(--primary)" },
  expense: { label: "Despesas", color: "var(--primary)" },
} satisfies ChartConfig;

/** Value of the month in consultation, drawn as a pill at the start of the dashed reference line. */
function ReferencePill({ viewBox, text }: { viewBox?: unknown; text: string }) {
  const { x = 0, y = 0 } = (viewBox ?? {}) as { x?: number; y?: number };
  const width = text.length * 6.4 + 18;
  return <g>
    <rect x={x + 2} y={y - 11} width={width} height={22} rx={11} className="fill-primary" />
    <text x={x + 2 + width / 2} y={y} textAnchor="middle" dominantBaseline="central"
      className="fill-primary-foreground text-[11px] font-semibold">{text}</text>
  </g>;
}

function FlowBars({ history, month, kind }: { history: MonthTotals[]; month: string; kind: "income" | "expense" }) {
  const gradient = useId().replace(/:/g, "") + kind;
  const data = history.map((item) => ({ month: item.month, [kind]: item[kind] / 100 }));
  const current = (history.find((item) => item.month === month)?.[kind] ?? 0) / 100;
  return (
    <>
      <ChartContainer config={flowConfig} className="aspect-auto h-64 w-full">
        <BarChart accessibilityLayer data={data} margin={{ top: 16, left: 0, right: 4 }} barCategoryGap="14%">
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={`var(--color-${kind})`} stopOpacity={0.95} />
              <stop offset="100%" stopColor={`var(--color-${kind})`} stopOpacity={0.12} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 6" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={10} tickFormatter={monthLabel} />
          <YAxis width={72} tickLine={false} axisLine={false} domain={[0, (max: number) => Math.max(max, 100)]}
            tickFormatter={(value: number) => compactCurrency.format(value)} />
          <ChartTooltip cursor={false} content={<ChartTooltipContent
            labelFormatter={(_, payload) => longMonth.format(new Date(payload[0]?.payload.month + "-01"))}
            formatter={(value) => <span className="font-medium tabular-nums">{money(Number(value))}</span>} />} />
          {current > 0 && <ReferenceLine y={current} stroke={`var(--color-${kind})`} strokeDasharray="6 6" strokeOpacity={0.8}
            label={(props: { viewBox?: unknown }) => <ReferencePill viewBox={props.viewBox} text={money(current)} />} />}
          <Bar dataKey={kind} fill={`url(#${gradient})`} radius={[6, 6, 0, 0]} maxBarSize={48}>
            {data.map((item) => <Cell key={item.month} fillOpacity={item.month === month ? 1 : 0.55}
              stroke={item.month === month ? `var(--color-${kind})` : "none"} strokeWidth={1.5} />)}
          </Bar>
        </BarChart>
      </ChartContainer>
      <ul className="sr-only">
        {history.map((item) => <li key={item.month}>{longMonth.format(new Date(item.month + "-01"))}: {money(item[kind] / 100)}</li>)}
      </ul>
    </>
  );
}

export function CashFlowChart({ history, month }: { history: MonthTotals[]; month: string }) {
  const [range, setRange] = useState<(typeof ranges)[number]>(6);
  const rangeId = useId();
  const shown = history.slice(-range);
  return (
    <Tabs defaultValue="income" className="gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList variant="pill" aria-label="Natureza exibida no gráfico">
          <TabsTrigger value="income" className="h-8">Receitas</TabsTrigger>
          <TabsTrigger value="expense" className="h-8">Despesas</TabsTrigger>
        </TabsList>
        <div className="flex items-center gap-2">
          <FieldLabel htmlFor={rangeId} className="sr-only">Período do gráfico</FieldLabel>
          <NativeSelect id={rangeId} value={range} onChange={(event) => setRange(Number(event.target.value) as typeof range)}
            className="h-9 rounded-full">
            {ranges.map((value) => <NativeSelectOption key={value} value={value}>{value} meses</NativeSelectOption>)}
          </NativeSelect>
        </div>
      </div>
      <TabsContent value="income"><FlowBars history={shown} month={month} kind="income" /></TabsContent>
      <TabsContent value="expense"><FlowBars history={shown} month={month} kind="expense" /></TabsContent>
    </Tabs>
  );
}

export function ExpensesDonut({ slices }: { slices: CategorySlice[] }) {
  const config = Object.fromEntries(slices.map(({ key, name, color }) => [key, { label: name, color }])) satisfies ChartConfig;
  const data = slices.map((slice) => ({ ...slice, reais: slice.cents / 100, fill: slice.color }));
  const top = slices[0];

  return (
    // The legend sits beside the donut only when the card itself is wide enough (not the viewport), else below it.
    <div className="@container">
      <div className="grid items-center gap-6 grid-cols-1 @lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <ChartContainer config={config} className="mx-auto aspect-square w-full max-w-60">
          <PieChart accessibilityLayer>
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey="key"
              formatter={(value, _, item) => (
                <span className="flex w-full justify-between gap-3">
                  <span className="text-muted-foreground">{item.payload.name}</span>
                  <span className="font-medium tabular-nums">{money(Number(value))}</span>
                </span>
              )} />} />
            <Pie data={data} dataKey="reais" nameKey="key" innerRadius="58%" outerRadius="100%" paddingAngle={1.5}
              stroke="var(--card)" strokeWidth={3}>
              <Label content={({ viewBox }) => viewBox && "cx" in viewBox && "cy" in viewBox ? (
                <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                  <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) - 11} className="fill-muted-foreground text-[0.72rem]">Maior categoria</tspan>
                  <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 12} className="fill-foreground text-base font-medium">
                    {top.name.length > 16 ? top.name.slice(0, 15) + "…" : top.name}
                  </tspan>
                </text>
              ) : null} />
            </Pie>
          </PieChart>
        </ChartContainer>
        <ul className="grid gap-3 text-sm">
          {slices.map(({ key, name, color, cents, share }) => (
            <li key={key} className="grid grid-cols-[auto_minmax(0,1fr)_auto_4rem] items-center gap-2.5">
              <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
              <span className="truncate">{name}</span>
              <span className="tabular-nums">{currency.format(cents / 100)}</span>
              <span className="text-right text-muted-foreground tabular-nums">({percent.format(share)})</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
