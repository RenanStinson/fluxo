import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { reviewTotals, type ReviewRow } from "@/lib/personal/csv-review";
import { formatCompetence } from "@/lib/personal/period";
import { statementHref } from "@/lib/personal/statement";
import { ClassificationSuggestion } from "./classification-suggestion";
import { FinancialAmount } from "./period-entries";

function Totals({ label, cents, hidden }: { label: string; cents: number; hidden: boolean }) {
  return <div className="min-w-0">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="font-semibold tabular-nums wrap-anywhere"><FinancialAmount cents={cents} hidden={hidden} /></dd>
  </div>;
}

export function CsvRowReview({ rows, choices, hidden, onChange, accepted, onAccept }: {
  rows: ReviewRow[];
  choices: string[];
  accepted: (string | null)[];
  onAccept: (index: number, id: string | null) => void;
  hidden: boolean;
  onChange: (index: number, choice: string) => void;
}) {
  const totals = reviewTotals(rows, choices);
  const warnings = rows.filter(item => item.alreadyImported || item.matches.length || item.repeated || item.differentAmount).length;
  return <>
    {totals && <dl className="grid grid-cols-2 gap-3 rounded-xl bg-muted p-4 text-sm sm:grid-cols-4">
      <Totals label="Receitas do arquivo" cents={totals.income} hidden={hidden} />
      <Totals label="Despesas do arquivo" cents={totals.expense} hidden={hidden} />
      <Totals label="Saldo do arquivo" cents={totals.balance} hidden={hidden} />
      <Totals label="Efeito no saldo" cents={totals.newBalance} hidden={hidden} />
    </dl>}
    <p className="text-sm text-muted-foreground">
      Cada registro novo entra como lançamento único, a conferir, no mês informado. Classificações e séries do arquivo ficam de fora.
    </p>
    {warnings > 0 && <p className="text-sm font-medium" role="status">
      {warnings === 1 ? "1 possível duplicata" : `${warnings} possíveis duplicatas`}. Começamos com essas linhas ignoradas.
    </p>}
    <ol className="flex min-w-0 flex-col divide-y">
      {rows.map((row, index) => {
        const month = row.date.slice(0, 7);
        const warning = row.alreadyImported || row.repeated || row.differentAmount || row.matches.length > 0;
        const selected = row.matches.find(item => item.id === choices[index]);
        return <li key={index} className="flex min-w-0 flex-col gap-2 py-4">
          <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-sm">
            <div className="min-w-0 flex-1 basis-48">
              <h4 className="font-semibold wrap-anywhere">{row.description}</h4>
              <p className="text-muted-foreground">{index + 1} · {row.date.length === 7
                ? formatCompetence(month) : row.date.split("-").reverse().join("/")}</p>
            </div>
            <p className="tabular-nums">{row.direction === "income" ? "Receita" : "Despesa"} · <FinancialAmount cents={row.cents} hidden={hidden} /></p>
          </div>
          {warning && <p className="text-sm text-muted-foreground" id={`aviso-${index}`}>
            {row.alreadyImported && "Identificador bancário já importado nesta conta. Esta linha será ignorada. "}
            {row.repeated && "Repetido no arquivo. "}
            {row.differentAmount && "O Extrato tem a mesma descrição e natureza neste mês, mas com outro valor. Confira antes de criar. "}
            {row.matches.length > 0 && "Há movimentações com o mesmo mês, natureza e valor no Extrato. "}
            {choices[index] === "new" && <strong>Você escolheu adicionar outra movimentação.</strong>}
          </p>}
          <Field className="min-w-0 gap-1 [&_[data-slot=native-select-wrapper]]:w-full">
            <FieldLabel htmlFor={`decisao-${index}`}>Ação <span className="sr-only">para o registro {index + 1}: {row.description}</span></FieldLabel>
            <NativeSelect id={`decisao-${index}`} className="h-11 w-full" value={choices[index]} disabled={row.alreadyImported}
              aria-describedby={warning ? `aviso-${index}` : undefined}
              onChange={event => onChange(index, event.target.value)}>
              <NativeSelectOption value="new">{warning ? "Criar mesmo assim" : "Criar lançamento"}</NativeSelectOption>
              <NativeSelectOption value="skip">Ignorar</NativeSelectOption>
              {row.matches.map((item, pos) => <NativeSelectOption key={item.id} value={item.id} disabled={item.linked}>
                {item.linked ? "Já vinculada" : "Vincular"} · {pos + 1}. {item.description}
                {item.installment ? ` · Parcela ${item.installment}` : item.schedule === "monthly" ? " · Recorrente" : ""}
              </NativeSelectOption>)}
            </NativeSelect>
          </Field>
          {choices[index] === "new" && row.suggestion && <ClassificationSuggestion
            item={row.suggestion} direction={row.direction} applied={!!accepted[index]}
            onToggle={() => onAccept(index, accepted[index] ? null : row.suggestion!.id)} />}
          {selected && <a href={statementHref(month) + "&ocorrencia=" + selected.id} target="_blank" rel="noopener noreferrer"
            className="flex min-h-11 items-center text-sm text-primary underline wrap-anywhere">
            Conferir {selected.description} no Extrato (nova aba)
          </a>}
        </li>;
      })}
    </ol>
    {totals && <p role="status" className="text-sm font-medium">
      Criar: {totals.added} · Vincular: {totals.linked} · Ignorar: {totals.skipped}
    </p>}
  </>;
}
