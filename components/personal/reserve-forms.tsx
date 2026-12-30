"use client";

import { useId, useRef, useState } from "react";
import { ArrowDownLeft, Edit3, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { recordMovement, removeGoal, removeMovement, saveGoal } from "@/lib/personal/reserve-actions";
import { goalInput, goalReference, movementInput, movementReference, type ReserveGoal } from "@/lib/personal/reserves";
import { formatCompetence } from "@/lib/personal/period";
import { ActionForm } from "./action-form";
import { ValidatedField } from "./form-errors";

function GoalFields({ owner, goal }: { owner: string; goal: string }) {
  return <>
    <input type="hidden" name="owner" value={owner} />
    <input type="hidden" name="goal" value={goal} />
  </>;
}

function MoneyField({ target }: { target?: number }) {
  const id = useId();
  const name = target === undefined ? "amount" : "target";
  return <ValidatedField name={name} htmlFor={id} label={name === "target" ? "Valor da meta (R$)" : "Valor (R$)"}>
    {control => <Input id={id} name={name} autoComplete="off" inputMode="decimal" required placeholder="0,00"
      defaultValue={target ? (target / 100).toFixed(2).replace(".", ",") : ""} {...control} />}
  </ValidatedField>;
}

export function GoalEditor({ owner, goal, initialId, empty }: {
  owner: string; goal?: ReserveGoal; initialId: string; empty?: boolean;
}) {
  const prefix = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(!!empty);
  const [notice, setNotice] = useState("");
  const [id, setId] = useState(initialId);
  return <Collapsible open={open} onOpenChange={value => { setOpen(value); setNotice(""); }}>
    <CollapsibleTrigger asChild>
      <Button ref={trigger} variant={goal ? "outline" : "default"} className="min-h-11" type="button">
        {goal ? <Edit3 aria-hidden="true" /> : <Plus aria-hidden="true" />}
        {open ? "Cancelar" : goal ? "Editar meta" : "Nova meta"}
      </Button>
    </CollapsibleTrigger>
    <CollapsibleContent className="pt-4">
      <ActionForm schema={goalInput} label={goal ? "Salvar alterações" : "Criar meta"} action={async form => {
        const result = await saveGoal(form);
        if (result.ok) {
          if (!goal) setId(crypto.randomUUID());
          setOpen(false);
          setNotice(result.message);
          trigger.current?.focus();
        }
        return result;
      }}>
        <input type="hidden" name="owner" value={owner} />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="mode" value={goal ? "edit" : "create"} />
        <ValidatedField name="name" label="Nome da meta" htmlFor={prefix + "-name"}>
          {control => <Input id={prefix + "-name"} name="name" required maxLength={72}
            placeholder="Ex.: Reserva de emergência" defaultValue={goal?.name ?? ""} {...control} />}
        </ValidatedField>
        <MoneyField target={goal?.target_cents ?? 0} />
      </ActionForm>
    </CollapsibleContent>
    <div role="status" className="text-sm">{notice}</div>
  </Collapsible>;
}

export function MovementEditor({ owner, goal, month, initialId }: {
  owner: string; goal: string; month: string; initialId: string;
}) {
  const prefix = useId();
  const [id, setId] = useState(initialId);
  return <Collapsible>
    <CollapsibleTrigger asChild>
      <Button variant="outline" type="button" className="min-h-11">
        <ArrowDownLeft aria-hidden="true" />Aporte ou retirada
      </Button>
    </CollapsibleTrigger>
    <CollapsibleContent className="pt-4">
      <ActionForm label="Registrar" reset schema={movementInput} action={async form => {
        const result = await recordMovement(form);
        if (result.ok) setId(crypto.randomUUID());
        return result;
      }}>
        <GoalFields owner={owner} goal={goal} />
        <input name="id" type="hidden" value={id} />
        <input name="month" type="hidden" value={month} />
        <p className="text-sm font-medium first-letter:uppercase">{formatCompetence(month)}</p>
        <div className="grid gap-3 sm:grid-cols-2 [&_[data-slot=native-select-wrapper]]:w-full">
          <ValidatedField name="kind" htmlFor={prefix + "-kind"} label="Movimentação">
            {control => <NativeSelect name="kind" id={prefix + "-kind"} className="w-full" {...control}>
              <NativeSelectOption value="deposit">Aporte</NativeSelectOption>
              <NativeSelectOption value="withdraw">Retirada</NativeSelectOption>
            </NativeSelect>}
          </ValidatedField>
          <MoneyField />
        </div>
      </ActionForm>
    </CollapsibleContent>
  </Collapsible>;
}

export function RemoveReserveItem({ owner, goal, record, description }: {
  owner: string; goal: string; record?: string; description: string;
}) {
  return <ActionForm label={record ? "Remover registro" : "Excluir meta"} confirm={description}
    schema={record ? movementReference : goalReference} action={record ? removeMovement : removeGoal}>
    <GoalFields owner={owner} goal={goal} />
    {record && <input type="hidden" name="id" value={record} />}
  </ActionForm>;
}
