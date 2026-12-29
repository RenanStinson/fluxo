"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Calculator, ChevronDown } from "lucide-react";
import { FeatureBadge } from "@/components/feature-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formInput, validateForm } from "@/lib/forms";
import { purchaseInput, simulatePurchase, type ProjectionBalance, type SimulatedPurchase } from "@/lib/personal/commitments";
import { formatCompetence } from "@/lib/personal/period";
import { ActionForm } from "./action-form";
import { ValidatedField } from "./form-errors";
import { FinancialAmount } from "./period-entries";
import { BetaCommentForm } from "./beta-comment-form";
import { usePurchaseReview } from "./purchase-draft";

export function PurchaseSimulator({ balances, owner, title }: {
  balances: ProjectionBalance[];
  owner: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const [installments, setInstallments] = useState(false);
  const [scenario, setScenario] = useState<SimulatedPurchase>();
  const [moving, startReview] = useTransition();
  const { update } = usePurchaseReview();
  const router = useRouter();
  const prefix = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const results = useRef<HTMLHeadingElement>(null);
  const months = balances.map(({ month }) => month);
  const schema = purchaseInput(months);
  const preview = scenario && simulatePurchase(balances, scenario);

  useEffect(() => {
    if (scenario) results.current?.focus();
  }, [scenario]);

  function toggle(value: boolean) {
    setOpen(value);
    setInstallments(false);
    setScenario(undefined);
    update(null);
    if (!value) trigger.current?.focus();
  }

  async function calculate(form: FormData) {
    const input = validateForm(schema, formInput(form));
    if (!input.success) return { ok: false, message: input.message, fieldErrors: input.fieldErrors };
    setScenario(input.data);
    return { ok: true, message: "" };
  }

  function review() {
    if (!scenario || moving) return;
    const id = crypto.randomUUID();
    toggle(false);
    update({ id, owner, expense: scenario });
    startReview(() => router.push(`/lancamentos/novo?simulacao=${id}`));
  }

  return <Collapsible open={open} onOpenChange={toggle} className="flex flex-col gap-3">
    <CollapsibleTrigger asChild>
      <Button ref={trigger} variant="outline" className="group min-h-11 w-full justify-between" disabled={moving}>
        <Calculator aria-hidden="true" />{title} <FeatureBadge feature="FLX-04" />
        <ChevronDown aria-hidden="true" className="group-data-[state=open]:rotate-180" />
      </Button>
    </CollapsibleTrigger>
    <CollapsibleContent>
      <Card>
        <CardHeader className="gap-1">
          <h2 className="font-semibold">{title} <FeatureBadge feature="FLX-04" /></h2>
          <p className="text-sm text-muted-foreground">Compare os saldos sem alterar o Extrato. A simulação fica apenas nesta aba e expira se você recarregar.</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div onChange={() => setScenario(undefined)}>
            <ActionForm action={calculate} label="Comparar saldos" wide schema={schema}>
              <ValidatedField name="amount" label="Valor total da compra (R$)" htmlFor={prefix + "-amount"}>
                {control => <Input id={prefix + "-amount"} name="amount" inputMode="decimal" maxLength={18}
                  autoComplete="off" placeholder="0,00" required {...control} />}
              </ValidatedField>
              <div className="grid gap-3 sm:grid-cols-2">
                <ValidatedField name="competence" label="Mês da primeira cobrança" htmlFor={prefix + "-month"}>
                  {control => <NativeSelect id={prefix + "-month"} name="competence" required {...control}>
                    {months.map(month => <NativeSelectOption key={month} value={month}>{formatCompetence(month)}</NativeSelectOption>)}
                  </NativeSelect>}
                </ValidatedField>
                <ValidatedField name="schedule" label="Pagamento" htmlFor={prefix + "-schedule"}>
                  {control => <NativeSelect id={prefix + "-schedule"} name="schedule" required {...control}
                    onChange={event => setInstallments(event.target.value === "installments")}>
                    <NativeSelectOption value="once">À vista</NativeSelectOption>
                    <NativeSelectOption value="installments">Parcelado</NativeSelectOption>
                  </NativeSelect>}
                </ValidatedField>
              </div>
              {installments && <ValidatedField name="installment_count" label="Quantidade de parcelas" htmlFor={prefix + "-count"}>
                {control => <Input id={prefix + "-count"} name="installment_count" inputMode="numeric" autoComplete="off"
                  placeholder="Ex.: 4" maxLength={6} required {...control} />}
              </ValidatedField>}
              <ValidatedField name="description" label="Descrição (opcional)" htmlFor={prefix + "-description"}>
                {control => <Input id={prefix + "-description"} name="description" placeholder="Compra" autoComplete="off"
                  maxLength={120} {...control} />}
              </ValidatedField>
            </ActionForm>
          </div>
          {preview && scenario && <div className="flex flex-col gap-3 border-t pt-4">
            <h3 className="scroll-mt-8 font-semibold focus-visible:outline-2 focus-visible:outline-ring" tabIndex={-1} ref={results}>
              Impacto no saldo mensal
            </h3>
            <div role="status" className="text-sm">
              {preview.firstDeficit ? <p>O saldo passa a ficar negativo em <strong>{formatCompetence(preview.firstDeficit.month)}</strong>.</p>
                : <p>A compra não cria novos meses com saldo negativo neste período.</p>}
              {preview.outside > 0 && <p>Após o período exibido, ainda restam <FinancialAmount cents={preview.outside} /> até {formatCompetence(preview.end)}.</p>}
            </div>
            <ul className="divide-y">{preview.comparison.map(row => <li key={row.month} className="flex flex-col gap-2 py-3">
              <h4 className="font-medium first-letter:uppercase">{formatCompetence(row.month)}</h4>
              <dl className="grid grid-cols-2 gap-2 text-sm tabular-nums sm:grid-cols-3">
                <div><dt className="text-muted-foreground">Saldo atual</dt><dd><FinancialAmount cents={row.balance} /></dd></div>
                <div><dt className="text-muted-foreground">Com a compra</dt>
                  <dd className="font-semibold"><FinancialAmount cents={row.after} /></dd></div>
                <div className="col-span-2 sm:col-span-1"><dt className="text-muted-foreground">
                  {row.installment ? `Parcela ${row.installment} de ${scenario.installment_count}` : "Impacto"}
                </dt><dd>{row.cost ? <FinancialAmount cents={-row.cost} /> : "Sem alteração"}</dd></div>
              </dl>
            </li>)}</ul>
            <Button onClick={review} disabled={moving} className="min-h-11">
              {moving ? "Abrindo…" : "Revisar em Novo lançamento"}
            </Button>
          </div>}
          <Button variant="outline" disabled={moving} className="min-h-11" onClick={() => toggle(false)}>Cancelar simulação</Button>
          <Collapsible>
            <CollapsibleTrigger asChild>
              <Button variant="link" className="px-0">Comentar sobre a simulação</Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-2"><BetaCommentForm feature="FLX-04" /></CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>
    </CollapsibleContent>
  </Collapsible>;
}
