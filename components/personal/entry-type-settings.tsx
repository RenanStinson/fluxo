"use client";

import { useState } from "react";
import { ChevronDown, CircleCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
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
      <div role="status">{notice && <Alert role="presentation"><CircleCheck aria-hidden="true" /><AlertDescription>{notice}</AlertDescription></Alert>}</div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {natures.map(({ value, label }) => {
          const items = types.filter((item) => item.direction === value);
          return <section key={value} aria-labelledby={`tipos-${value}`} className="min-w-0 space-y-2">
            <h3 id={`tipos-${value}`} className="font-semibold">{label}</h3>
            {!items.length && <p className="text-sm text-muted-foreground">Nenhum tipo cadastrado.</p>}
            {items.map((item) => <Collapsible key={item.id} className="group rounded-md border">
              <CollapsibleTrigger asChild>
                <Button type="button" variant="ghost" className="h-auto min-h-11 w-full justify-start gap-2 rounded-md px-3 py-2 text-left font-normal whitespace-normal justify-between">
                  <span className="min-w-0 break-words font-medium">{item.name}</span>
                  <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
                    <Badge variant={item.active ? "secondary" : "outline"}>{item.active ? "Ativo" : "Desativado"}</Badge>
                    <ChevronDown aria-hidden="true" className="size-4 transition-transform group-data-[state=open]:rotate-180" />
                  </span>
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-3 border-t p-3">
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
              </CollapsibleContent>
            </Collapsible>)}
          </section>;
        })}
      </div>
    </CardContent>
  </Card>;
}
