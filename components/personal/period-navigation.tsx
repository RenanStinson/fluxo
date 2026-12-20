import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adjacentMonth, firstMonth, lastMonth } from "@/lib/personal/period";

export function PeriodNavigation({ month, path }: { month: string; path: "/dashboard" | "/extrato" }) {
  const previous = adjacentMonth(month, -1);
  const next = adjacentMonth(month, 1);

  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <form action={path} className="flex flex-wrap items-end gap-2" aria-label="Selecionar período">
        <div className="space-y-1.5">
          <Label htmlFor="mes">Mês de referência</Label>
          <Input key={month} id="mes" name="mes" type="month"
            min={firstMonth} max={lastMonth} defaultValue={month} required />
        </div>
        <Button type="submit" variant="outline">Consultar</Button>
      </form>
      <nav aria-label="Navegação mensal" className="flex flex-wrap gap-2">
        {previous ? <Button asChild variant="outline">
          <Link href={`${path}?mes=${previous}`} prefetch={false}><ArrowLeft aria-hidden="true" /> Anterior</Link>
        </Button> : <Button variant="outline" disabled><ArrowLeft aria-hidden="true" /> Anterior</Button>}
        {next ? <Button asChild variant="outline">
          <Link href={`${path}?mes=${next}`} prefetch={false}>Seguinte <ArrowRight aria-hidden="true" /></Link>
        </Button> : <Button variant="outline" disabled>Seguinte <ArrowRight aria-hidden="true" /></Button>}
      </nav>
    </div>
  );
}
