import Form from "next/form";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { categoryUsages, type Category, type EntryType } from "@/lib/personal/model";
import { adjacentMonth, firstMonth, lastMonth } from "@/lib/personal/period";
import { statementHref, type StatementFilters as Filters, type statementHistoryYears } from "@/lib/personal/statement";

export function StatementFilters({ month, currentYear, history, filters, categories, types }: {
  month: string;
  currentYear: number;
  history?: ReturnType<typeof statementHistoryYears>;
  filters: Filters;
  categories: Category[];
  types: EntryType[];
}) {
  const year = history?.year;
  const href = statementHref(month, filters, year);
  const previousMonth = adjacentMonth(month, -1);
  const nextMonth = adjacentMonth(month, 1);
  const previous = history
    ? history.year > history.first && statementHref(month, filters, history.year - 1)
    : previousMonth && statementHref(previousMonth, filters);
  const next = history
    ? history.year < history.latest && statementHref(month, filters, history.year + 1)
    : nextMonth && statementHref(nextMonth, filters);

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Visão do extrato" className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant={history ? "outline" : "secondary"}>
          <Link href={statementHref(month, filters)} aria-current={history ? undefined : "page"} prefetch={false}>Por mês</Link>
        </Button>
        <Button asChild size="sm" variant={history ? "secondary" : "outline"}>
          <Link href={statementHref(month, filters, year ?? currentYear)} aria-current={history ? "page" : undefined} prefetch={false}>Histórico</Link>
        </Button>
      </nav>
      <nav aria-label={history ? "Navegação anual" : "Navegação mensal"} className="flex flex-wrap gap-2">
        <Button asChild={!!previous} variant="outline" size="sm" disabled={!previous}>
          {previous ? <Link href={previous} prefetch={false}><ArrowLeft aria-hidden="true" />{history ? "Ano anterior" : "Anterior"}</Link>
            : <><ArrowLeft aria-hidden="true" />{history ? "Ano anterior" : "Anterior"}</>}
        </Button>
        <Button asChild={!!next} variant="outline" size="sm" disabled={!next}>
          {next ? <Link href={next} prefetch={false}>{history ? "Ano seguinte" : "Seguinte"}<ArrowRight aria-hidden="true" /></Link>
            : <>{history ? "Ano seguinte" : "Seguinte"}<ArrowRight aria-hidden="true" /></>}
        </Button>
      </nav>
    </div>
    <Form key={href} action="/extrato" prefetch={false} aria-label="Filtros do extrato"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 [&_[data-slot=native-select-wrapper]]:w-full">
      {history ? <div className="space-y-1.5">
        <input type="hidden" name="mes" value={month} />
        <Label htmlFor="extrato-ano">Ano do histórico</Label>
        <Input id="extrato-ano" name="ano" type="number" min={history.first} max={history.latest} step={1} defaultValue={year} required />
      </div> : <div className="space-y-1.5">
        <Label htmlFor="extrato-mes">Mês e ano</Label>
        <Input id="extrato-mes" name="mes" type="month" defaultValue={month}
          pattern="(19[0-9]{2}|[2-9][0-9]{3})-(0[1-9]|1[0-2])" placeholder="AAAA-MM"
          min={firstMonth} max={lastMonth} required />
      </div>}
      <div className="space-y-1.5">
        <Label htmlFor="extrato-natureza">Natureza</Label>
        <NativeSelect id="extrato-natureza" name="natureza" defaultValue={filters.natureza}>
          <NativeSelectOption value="">Todas</NativeSelectOption>
          <NativeSelectOption value="income">Receita</NativeSelectOption>
          <NativeSelectOption value="expense">Despesa</NativeSelectOption>
        </NativeSelect>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="extrato-modalidade">Modalidade</Label>
        <NativeSelect id="extrato-modalidade" name="modalidade" defaultValue={filters.modalidade}>
          <NativeSelectOption value="">Todas</NativeSelectOption>
          <NativeSelectOption value="once">Única</NativeSelectOption>
          <NativeSelectOption value="monthly">Recorrente</NativeSelectOption>
          <NativeSelectOption value="installments">Parcelamento</NativeSelectOption>
        </NativeSelect>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="extrato-categoria">Categoria</Label>
        <NativeSelect id="extrato-categoria" name="categoria" defaultValue={filters.categoria}>
          <NativeSelectOption value="">Todas</NativeSelectOption>
          <NativeSelectOption value="sem">Sem categoria</NativeSelectOption>
          {categories.map(({ id, name, usage_scope, active }) => <NativeSelectOption key={id} value={id}>
            {name} ({categoryUsages[usage_scope]}{active ? "" : ", desativada"})
          </NativeSelectOption>)}
        </NativeSelect>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="extrato-tipo">Tipo</Label>
        <NativeSelect id="extrato-tipo" name="tipo" defaultValue={filters.tipo}>
          <NativeSelectOption value="">Todos</NativeSelectOption>
          <NativeSelectOption value="sem">Sem tipo</NativeSelectOption>
          {types.map(({ id, name, direction, active }) => <NativeSelectOption key={id} value={id}>
            {name} ({direction === "income" ? "receita" : "despesa"}{active ? "" : ", desativado"})
          </NativeSelectOption>)}
        </NativeSelect>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="extrato-descricao">Descrição</Label>
        <Input id="extrato-descricao" name="descricao" type="search" defaultValue={filters.descricao} maxLength={120} />
      </div>
      <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-3">
        <Button type="submit">Aplicar filtros</Button>
        {Object.values(filters).some(Boolean) && <Button variant="ghost" asChild>
          <Link href={statementHref(month, undefined, year)} prefetch={false}>Limpar filtros</Link>
        </Button>}
      </div>
    </Form>
  </div>;
}
