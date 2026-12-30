import Form from "next/form";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { categoryUsages, type Category, type EntryType } from "@/lib/personal/model";
import { adjacentMonth, firstMonth, lastMonth } from "@/lib/personal/period";
import { statementHref, type StatementFilters as Filters, type statementHistoryYears } from "@/lib/personal/statement";

export function StatementFilters({ review, month, currentYear, history, filters, categories, types }: {
  review: boolean;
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

  const { descricao, conferencia, natureza, modalidade, categoria, tipo } = filters;
  const labels: Record<keyof Filters, string> = {
    conferencia: conferencia === "pendente" ? "A conferir" : "Pagas ou recebidas",
    natureza: natureza === "income" ? "Receitas" : "Despesas",
    modalidade: modalidade === "once" ? "Única" : modalidade === "monthly" ? "Recorrente" : "Parcelamento",
    categoria: categoria === "sem" ? "Sem categoria" : `Categoria: ${categories.find(item => item.id === categoria)?.name ?? ""}`,
    tipo: tipo === "sem" ? "Sem tipo" : `Tipo: ${types.find(item => item.id === tipo)?.name ?? ""}`,
    descricao: `Busca: ${descricao}`,
  };
  const active = (Object.keys(filters) as (keyof Filters)[]).filter(key => filters[key]);

  return <div className="space-y-3 sm:space-y-4">
    <div className="statement-nav flex flex-wrap items-center justify-between gap-2">
      <nav aria-label="Visão do extrato" className="flex flex-1 gap-1 rounded-full border bg-card/90 p-1 sm:flex-none">
        <Button asChild size="sm" variant={history ? "ghost" : "default"} className="h-11 flex-1 px-3 sm:flex-none sm:px-4">
          <Link href={statementHref(month, filters)} aria-current={history ? undefined : "page"} prefetch={false}>Por mês</Link>
        </Button>
        <Button asChild size="sm" variant={history ? "default" : "ghost"} className="h-11 flex-1 px-3 sm:flex-none sm:px-4">
          <Link href={statementHref(month, filters, year ?? currentYear)} aria-current={history ? "page" : undefined} prefetch={false}>Histórico</Link>
        </Button>
      </nav>
      <nav aria-label={history ? "Navegação anual" : "Navegação mensal"} className="flex flex-wrap gap-2 max-sm:ml-auto">
        <Button asChild={!!previous} variant="outline" size="sm" disabled={!previous} className="h-11 bg-card/90">
          {previous ? <Link href={previous} prefetch={false}><ArrowLeft aria-hidden="true" />{history ? "Ano anterior" : "Anterior"}</Link>
            : <><ArrowLeft aria-hidden="true" />{history ? "Ano anterior" : "Anterior"}</>}
        </Button>
        <Button asChild={!!next} variant="outline" size="sm" disabled={!next} className="h-11 bg-card/90">
          {next ? <Link href={next} prefetch={false}>{history ? "Ano seguinte" : "Seguinte"}<ArrowRight aria-hidden="true" /></Link>
            : <>{history ? "Ano seguinte" : "Seguinte"}<ArrowRight aria-hidden="true" /></>}
        </Button>
      </nav>
    </div>
    <Form key={href} action="/extrato" prefetch={false} aria-label="Filtros do extrato">
      {/* Retain the selected period and filters when submitting a search with the panel closed. */}
      <Collapsible className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Label htmlFor="extrato-descricao" className="sr-only">Buscar pela descrição</Label>
            <Input id="extrato-descricao" name="descricao" type="search" defaultValue={descricao} maxLength={120}
              placeholder="Buscar descrição" enterKeyHint="search" className="h-12 pr-12" />
            <Button type="submit" variant="ghost" size="icon" aria-label="Buscar no extrato"
              className="absolute top-1/2 right-0.5 size-11 -translate-y-1/2">
              <Search aria-hidden="true" />
            </Button>
          </div>
          <CollapsibleTrigger asChild>
            <Button type="button" variant={active.length ? "default" : "outline"} size="icon"
              className="size-12" aria-label={active.length ? "Filtros, com filtros aplicados" : "Filtros"}>
              <SlidersHorizontal aria-hidden="true" />
            </Button>
          </CollapsibleTrigger>
        </div>
        {active.length > 0 && <nav aria-label="Filtros aplicados" className="flex flex-wrap items-center gap-2">
          {active.map(key => <Button key={key} asChild variant="secondary" className="min-h-11 max-w-full">
            <Link href={statementHref(month, { ...filters, [key]: "" }, year)} prefetch={false}
              aria-label={`Remover filtro: ${labels[key]}`}>
              <span className="truncate">{labels[key]}</span><X aria-hidden="true" />
            </Link>
          </Button>)}
          {active.length > 1 && <Button variant="ghost" asChild className="min-h-11">
            <Link href={statementHref(month, undefined, year)} prefetch={false}>Limpar filtros</Link>
          </Button>}
        </nav>}
        <CollapsibleContent forceMount className="grid grid-cols-1 gap-3 rounded-2xl border bg-card/90 p-4 shadow-sm data-[state=closed]:hidden
          sm:grid-cols-2 lg:grid-cols-3 [&_[data-slot=native-select-wrapper]]:w-full">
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
          {review && <div className="space-y-1.5">
            <Label htmlFor="extrato-conferencia">Conferência</Label>
            <NativeSelect id="extrato-conferencia" name="conferencia" defaultValue={filters.conferencia}>
              <NativeSelectOption value="">Todas</NativeSelectOption>
              <NativeSelectOption value="pendente">A conferir</NativeSelectOption>
              <NativeSelectOption value="confirmado">Pagas ou recebidas</NativeSelectOption>
            </NativeSelect>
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
          <Button type="submit" className="sm:col-span-2 lg:col-span-3">Aplicar filtros</Button>
        </CollapsibleContent>
      </Collapsible>
    </Form>
  </div>;
}
