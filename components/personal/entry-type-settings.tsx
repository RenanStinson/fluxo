"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { setEntryTypeStatus } from "@/lib/personal/actions";
import type { EntryType } from "@/lib/personal/model";
import { ActionForm } from "./action-form";
import { DeleteForm, EntryTypeForm } from "./financial-forms";

const natures = [{ value: "expense", label: "Despesas" }, { value: "income", label: "Receitas" }] as const;

export function EntryTypeSettings({ types }: { types: EntryType[] }) {
  const [notice, setNotice] = useState("");

  return <Card id="tipos-de-lancamento" className="scroll-mt-4 lg:col-span-2">
    <CardHeader><h2 className="text-lg font-semibold">Tipos de lançamento</h2></CardHeader>
    <CardContent className="space-y-5">
      <div className="max-w-sm">
        <EntryTypeForm onSaved={setNotice} />
      </div>
      <p role="status" className={notice ? "text-sm text-positive" : "sr-only"}>{notice}</p>
      <div className="grid gap-4 md:grid-cols-2">
        {natures.map(({ value, label }) => {
          const items = types.filter((item) => item.direction === value);
          return <section key={value} aria-labelledby={`tipos-${value}`} className="min-w-0 space-y-2">
            <h3 id={`tipos-${value}`} className="font-semibold">{label}</h3>
            {!items.length && <p className="text-sm text-muted-foreground">Nenhum tipo cadastrado.</p>}
            {items.map((item) => <details key={item.id} className="group rounded-md border">
              <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 focus-visible:outline-2 focus-visible:outline-ring">
                <span className="min-w-0 break-words font-medium">{item.name}</span>
                <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
                  {item.active ? "Ativo" : "Desativado"}
                  <ChevronDown aria-hidden="true" className="size-4 group-open:rotate-180" />
                </span>
              </summary>
              <div className="space-y-3 border-t p-3">
                <EntryTypeForm key={`${item.name}:${item.direction}`} item={item} onSaved={setNotice} />
                <div className="flex flex-wrap items-start gap-3">
                  <ActionForm action={async (form) => {
                    const result = await setEntryTypeStatus(form);
                    if (!result.ok) return result;
                    setNotice(result.message);
                    return { ...result, message: "" };
                  }} label={item.active ? "Desativar" : "Ativar"}>
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="active" value={String(!item.active)} />
                  </ActionForm>
                  <DeleteForm id={item.id} kind="type" label="Excluir tipo" onSaved={setNotice}
                    confirm={`Excluir o tipo ${item.name} de ${value === "expense" ? "despesa" : "receita"}?`} />
                </div>
              </div>
            </details>)}
          </section>;
        })}
      </div>
    </CardContent>
  </Card>;
}
