"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { ArrowRight, FileUp } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { commitCsv, previewCsv } from "@/lib/personal/csv-actions";
import { readOfx, type OfxRow } from "@/lib/personal/ofx-input";
import { mapCsv, maxBytes, readCsv, type CsvTable } from "@/lib/personal/csv-input";
import { defaultChoice, reviewTotals, type CsvReview } from "@/lib/personal/csv-review";
import { formatCompetence } from "@/lib/personal/period";
import { statementHref } from "@/lib/personal/statement";
import { ConfirmDialog } from "./confirm-dialog";
import { FinancialAmount } from "./period-entries";
import { CsvRowReview } from "./csv-row-review";

export { CsvHistory } from "./csv-history";

const columns = { date: "Data ou competência", description: "Descrição", amount: "Valor em reais", direction: "Natureza" } as const;

function Mapping({ table, update, hidden }: { table: CsvTable; update: (next: CsvTable) => void; hidden: boolean }) {
  const id = useId();
  return <>
    <div className="grid min-w-0 gap-4 sm:grid-cols-2 [&_[data-slot=native-select-wrapper]]:w-full">
      {(Object.keys(columns) as Array<keyof typeof columns>).map(field => <Field key={field}>
        <FieldLabel htmlFor={id + field}>{columns[field]}</FieldLabel>
        <NativeSelect id={id + field} className="h-11 w-full" value={table.mapping[field]} name={field}
          onChange={e => update({ ...table, mapping: { ...table.mapping, [field]: Number(e.target.value) } })}>
          <NativeSelectOption value={-1} disabled={field !== "direction"}>
            {field === "direction" ? "Pelo sinal do valor" : "Escolha a coluna"}
          </NativeSelectOption>
          {table.headers.map((label, i) => <NativeSelectOption key={i} value={i}>{i + 1}. {label}</NativeSelectOption>)}
        </NativeSelect>
        {!hidden && table.mapping[field] >= 0 && <p className="line-clamp-2 text-xs wrap-anywhere text-muted-foreground">
          Exemplo: {table.lines[0][table.mapping[field]] || "Em branco"}
        </p>}
      </Field>)}
      <Field>
        <FieldLabel htmlFor={id + "decimal"}>Formato dos valores</FieldLabel>
        <NativeSelect id={id + "decimal"} name="decimal" className="h-11 w-full" value={table.mapping.decimal}
          onChange={e => update({ ...table, mapping: { ...table.mapping, decimal: e.target.value === "." ? "." : "," } })}>
          <NativeSelectOption value=",">1.234,56 (vírgula decimal)</NativeSelectOption>
          <NativeSelectOption value=".">1,234.56 (ponto decimal)</NativeSelectOption>
        </NativeSelect>
      </Field>
    </div>
    <p className="text-sm text-muted-foreground">
      Use DD/MM/AAAA, AAAA-MM-DD ou mês e ano. Com sinal, negativos são despesas e positivos são receitas.
      Se as despesas vierem sem sinal, selecione a coluna de natureza.
    </p>
  </>;
}

function bankPeriod(rows: OfxRow[]) {
  const dates = rows.map(row => row.date).sort();
  const display = (value: string) => value.split("-").reverse().join("/");
  return dates[0] === dates.at(-1) ? display(dates[0]) : display(dates[0]) + " a " + display(dates.at(-1)!);
}

export function ImportWizard({ owner, hidden, ofx }: { owner: string; hidden: boolean; ofx: boolean }) {
  const [bankRows, setBankRows] = useState<OfxRow[]>();
  const [table, setTable] = useState<CsvTable>();
  const [review, setReview] = useState<CsvReview>();
  const [accepted, setAccepted] = useState<(string | null)[]>([]);
  const [choices, setChoices] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState("");
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const submit = useRef<HTMLButtonElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (errors.length) alert.current?.focus();
  }, [errors]);
  useEffect(() => {
    if (review || success || bankRows) heading.current?.focus();
  }, [review, success, bankRows]);
  const totals = review && reviewTotals(review.rows, choices);
  const changes = totals && (totals.added || totals.linked);

  function reset() {
    setBankRows(undefined);
    setTable(undefined);
    setReview(undefined);
    setAccepted([]);
    setChoices([]);
    setErrors([]);
    if (file.current) file.current.value = "";
  }

  function chooseFile(selected?: File) {
    reset();
    setSuccess("");
    if (!selected) return;
    if (selected.size > maxBytes) return setErrors(["Use um arquivo de até 512 KiB."]);
    const extension = ofx ? ".ofx" : ".csv";
    if (!selected.name.toLowerCase().endsWith(extension)) return setErrors(["Selecione um arquivo com a extensão " + extension + "."]);
    start(async () => {
      try {
        if (ofx) {
          setBankRows(await readOfx(new Uint8Array(await selected.arrayBuffer()), owner));
          return;
        }
        const source = new TextDecoder("utf-8", { fatal: true }).decode(await selected.arrayBuffer());
        setTable(readCsv(source));
      } catch (error) {
        setErrors([error instanceof Error && !(error instanceof TypeError) ? error.message : ofx ? "Confira a codificação do OFX. Use UTF-8 ou Windows-1252." : "Exporte novamente o arquivo como CSV UTF-8."]);
      }
    });
  }

  function preview() {
    const result = bankRows ? { rows: bankRows, errors: [] } : table && mapCsv(table, table.mapping);
    if (!result) return;
    if (result.errors.length) return setErrors(result.errors);
    setErrors([]);
    start(async () => {
      try {
        const response = await previewCsv({ owner, rows: result.rows });
        if (!response.ok) return setErrors([response.message]);
        setReview(response.review);
        setAccepted(response.review.rows.map(() => null));
        setChoices(response.review.rows.map(defaultChoice));
      } catch {
        setErrors(["Falha ao preparar a prévia. Confira a conexão e tente novamente."]);
      }
    });
  }

  function save() {
    if (!review || !totals || !changes || pending) return;
    setErrors([]);
    start(async () => {
      try {
        const rows = review.rows.map(({ date, description, direction, cents, ofxKey }) => ({ date, description, direction, cents, ofxKey }));
        const response = await commitCsv({ owner, rows, choices, accepted, revision: review.revision });
        if (!response.ok) return setErrors([response.message]);
        reset();
        setSuccess(rows.find((_, index) => choices[index] !== "skip")!.date.slice(0, 7));
      } catch {
        setErrors(["A conexão falhou. Confira o histórico antes de tentar novamente."]);
      }
    });
  }

  return <Card aria-busy={pending}>
    <CardHeader>
      <h3 ref={heading} tabIndex={-1} className="text-lg font-semibold focus-visible:outline-ring">
        {review ? "3. Revise as movimentações" : bankRows ? "2. Confira o período" : table ? "2. Confira as colunas" : "1. Escolha o arquivo"}
      </h3>
      <CardDescription>{review
        ? "Só as linhas marcadas como novas entram no saldo. Vincular mantém o lançamento original e o estado da conferência."
        : ofx ? "Extrato bancário em reais, de uma conta por arquivo. Use OFX 1 ou 2, até 512 KiB e 300 movimentações."
        : "CSV em UTF-8 com cabeçalho, até 512 KiB, 300 registros e 32 colunas. Use ponto e vírgula, vírgula ou tabulação."}</CardDescription>
    </CardHeader>
    <CardContent className="flex min-w-0 flex-col gap-4">
      {success && <Alert role="status">
        <AlertTitle>Lote registrado</AlertTitle>
        <AlertDescription>
          <Link href={statementHref(success)} className="underline">Ver o Extrato de {formatCompetence(success)}</Link>
          <Link href={`/extrato/importar?mes=${success}${ofx ? "&formato=ofx" : ""}#historico`} className="underline">Revisar o lote no histórico</Link>
        </AlertDescription>
      </Alert>}
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
        <Field hidden={Boolean(review)} className={review ? "hidden" : ""}>
          <FieldLabel htmlFor="arquivo-csv"><FileUp aria-hidden="true" />Arquivo {ofx ? "OFX" : "CSV"}</FieldLabel>
          <Input type="file" id="arquivo-csv" ref={file} accept={ofx ? ".ofx,application/x-ofx" : ".csv,text/csv"} className="h-11 min-w-0 max-w-full"
            onChange={event => chooseFile(event.target.files?.[0])} />
        </Field>
        {bankRows && !review && <form className="flex flex-col gap-3" onSubmit={event => {
          event.preventDefault();
          preview();
        }}>
          <p className="font-medium">{bankRows.length === 1 ? "1 movimentação" : bankRows.length + " movimentações"} · {bankPeriod(bankRows)}</p>
          <p className="text-sm text-muted-foreground">O arquivo fica no dispositivo. Para revisar, enviamos data, descrição, natureza, valor e um código para identificar repetições. Confira cada linha antes de importar.</p>
          <Button type="submit" className="min-h-11">Revisar movimentações <ArrowRight aria-hidden="true" /></Button>
        </form>}
        {table && !review && <form noValidate className="flex min-w-0 flex-col gap-4"
          onSubmit={event => { event.preventDefault(); preview(); }}>
          <p className="text-sm">{table.lines.length === 1 ? "1 registro." : `${table.lines.length} registros.`} O arquivo fica neste dispositivo. Apenas os campos selecionados são enviados para revisão.</p>
          <Mapping table={table} hidden={hidden} update={next => { setErrors([]); setTable(next); }} />
          <Button type="submit" className="min-h-11">Revisar movimentações <ArrowRight aria-hidden="true" /></Button>
        </form>}
        {review && <CsvRowReview rows={review.rows} choices={choices} hidden={hidden}
          accepted={accepted} onAccept={(index, id) => {
            setAccepted(values => values.map((item, i) => i === index ? id : item));
          }}
          onChange={(index, choice) => {
            setAccepted(values => values.map((item, i) => i === index ? null : item));
            setErrors([]);
            setChoices(values => values.map((item, i) => i === index ? choice : item));
          }} />}
        {review && !totals && <p role="alert" className="text-sm text-destructive">
          Cada ocorrência pode ser vinculada uma vez. Revise os vínculos repetidos.
        </p>}
        {review && totals && !changes && <p role="status">Todas as linhas serão ignoradas. Escolha ao menos uma para criar ou vincular.</p>}
        {pending && <p role="status">Processando…</p>}
        {errors.length > 0 && <Alert role="alert" ref={alert} tabIndex={-1} variant="destructive">
          <AlertTitle>{errors.length === 1 ? "Confira a importação" : `${errors.length} registros precisam de correção`}</AlertTitle>
          <AlertDescription><ul>{errors.slice(0, 8).map(message => <li key={message}>{message}</li>)}</ul>
            {errors.length > 8 && <p>Corrija os primeiros oito registros indicados e tente novamente.</p>}
          </AlertDescription>
        </Alert>}
        <div className="flex flex-wrap gap-2">
          {review && <Button type="button" ref={submit} disabled={!changes} className="min-h-11" onClick={() => setConfirming(true)}>
            Confirmar importação
          </Button>}
          {review && <Button variant="outline" className="min-h-11" onClick={() => {
            setReview(undefined); setErrors([]); heading.current?.focus();
          }}>{ofx ? "Voltar ao período" : "Voltar às colunas"}</Button>}
          {(table || bankRows) && <Button variant="ghost" className="min-h-11" onClick={() => {
            reset(); setSuccess(""); heading.current?.focus();
          }}>Cancelar</Button>}
        </div>
      </fieldset>
      {totals && <ConfirmDialog open={confirming} onOpenChange={setConfirming} title="Importar este lote?"
        returnFocus={submit} confirmLabel="Importar agora" destructive={false}
        description={<>
          Criar: {totals.added}. Vincular: {totals.linked}. Ignorar: {totals.skipped}.
          {!hidden && <> Variação no saldo: <FinancialAmount cents={totals.newBalance} />.</>}
          {"\n\n"}Você poderá revisar e desfazer o lote no histórico.
        </>} onConfirm={() => { setConfirming(false); save(); }} />}
    </CardContent>
  </Card>;
}
