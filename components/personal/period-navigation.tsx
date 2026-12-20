import Form from "next/form";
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
      <Form action={path} className="flex w-full flex-wrap items-end gap-2 sm:w-auto" aria-label="Selecionar período">
        <div className="min-w-0 flex-1 space-y-1.5 sm:flex-none">
          <Label htmlFor="mes">Mês de referência</Label>
          <Input key={month} id="mes" name="mes" type="month"
            min={firstMonth} max={lastMonth} defaultValue={month} required />
        </div>
        <Button type="submit" variant="outline" className="min-h-11 sm:min-h-9">Consultar</Button>
      </Form>
      <nav aria-label="Navegação mensal" className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
        {previous ? <Button asChild variant="outline" className="min-h-11 sm:min-h-9">
          <Link href={`${path}?mes=${previous}`}><ArrowLeft aria-hidden="true" /> Anterior</Link>
        </Button> : <Button variant="outline" className="min-h-11 sm:min-h-9" disabled><ArrowLeft aria-hidden="true" /> Anterior</Button>}
        {next ? <Button asChild variant="outline" className="min-h-11 sm:min-h-9">
          <Link href={`${path}?mes=${next}`}>Seguinte <ArrowRight aria-hidden="true" /></Link>
        </Button> : <Button variant="outline" className="min-h-11 sm:min-h-9" disabled>Seguinte <ArrowRight aria-hidden="true" /></Button>}
      </nav>
    </div>
  );
}
