import Form from "next/form";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adjacentMonth, firstMonth, lastMonth } from "@/lib/personal/period";

const shortCompetence = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

/** Compact month switcher in a single pill: previous, month field with Consultar, next. */
export function MonthSwitcher({ month, path }: { month: string; path: "/dashboard" | "/extrato" }) {
  const previous = adjacentMonth(month, -1);
  const next = adjacentMonth(month, 1);
  const describe = (value: string) => shortCompetence.format(new Date(value + "-01"));
  const step = "size-10 shrink-0";

  return (
    <div className="flex w-full items-center gap-1 rounded-full border bg-card/90 p-1 shadow-sm sm:w-auto">
      {previous ? <Button asChild size="icon" variant="ghost" className={step}>
        <Link href={`${path}?mes=${previous}`} aria-label={`Anterior: ${describe(previous)}`}><ChevronLeft aria-hidden="true" /></Link>
      </Button> : <Button size="icon" variant="ghost" className={step} disabled aria-label="Anterior"><ChevronLeft aria-hidden="true" /></Button>}
      <Form action={path} className="flex min-w-0 flex-1 items-center gap-1 sm:flex-none" aria-label="Selecionar período">
        <Label htmlFor="mes" className="sr-only">Mês de referência</Label>
        <Input key={month} id="mes" name="mes" type="month" min={firstMonth} max={lastMonth} defaultValue={month} required
          className="h-10 min-w-0 flex-1 rounded-full border-0 px-3 shadow-none sm:w-[10.5rem] sm:flex-none" />
        <Button type="submit" size="sm" variant="secondary" className="h-9">Consultar</Button>
      </Form>
      {next ? <Button asChild size="icon" variant="ghost" className={step}>
        <Link href={`${path}?mes=${next}`} aria-label={`Seguinte: ${describe(next)}`}><ChevronRight aria-hidden="true" /></Link>
      </Button> : <Button size="icon" variant="ghost" className={step} disabled aria-label="Seguinte"><ChevronRight aria-hidden="true" /></Button>}
    </div>
  );
}
