"use client";

import { useId, useState } from "react";
import { FeatureBadge } from "@/components/feature-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { deleteClassificationRule, saveClassificationRule, setRuleStatus } from "@/lib/personal/actions";
import { availableTargets, ruleInput, ruleReference, ruleState, type ClassificationRule, type RuleBook } from "@/lib/personal/classification";
import { categorySupports, type Category, type EntryType } from "@/lib/personal/model";
import { ActionForm } from "./action-form";
import { BetaCommentForm } from "./beta-comment-form";
import { ValidatedField } from "./form-errors";

type Options = { categories: Category[]; types: EntryType[] };

function RuleEditor({ rule, categories, types, owner, priority, onSaved }: Options & {
  owner: string;
  rule?: ClassificationRule;
  priority: number;
  onSaved: (message: string) => void;
}) {
  const prefix = useId();
  const [direction, setDirection] = useState(rule?.direction ?? "expense");
  const compatibleTypes = types.filter(t => t.active && t.direction === direction);
  const compatibleCategories = categories.filter(c => c.active && categorySupports(c, direction));

  return <ActionForm schema={ruleInput} label={rule ? "Salvar alterações" : "Criar regra"} action={async form => {
    const result = await saveClassificationRule(form);
    if (result.ok) onSaved(result.message);
    return result;
  }}>
    <input type="hidden" name="owner" value={owner} />
    <input type="hidden" name="id" value={rule?.id ?? ""} />
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 [&_[data-slot=native-select-wrapper]]:w-full">
      <ValidatedField name="direction" htmlFor={prefix + "-natureza"} label="Natureza">
        {control => <NativeSelect {...control} id={prefix + "-natureza"} name="direction" className="w-full" value={direction}
          onChange={event => setDirection(event.target.value === "income" ? "income" : "expense")}>
          <NativeSelectOption value="expense">Despesa</NativeSelectOption>
          <NativeSelectOption value="income">Receita</NativeSelectOption>
        </NativeSelect>}
      </ValidatedField>
      <div className="lg:col-span-2">
        <ValidatedField name="pattern" htmlFor={prefix + "-trecho"} label="Descrição contém">
          {control => <Input {...control} name="pattern" id={prefix + "-trecho"} defaultValue={rule?.pattern} required
            minLength={2} maxLength={80} placeholder="Ex.: supermercado" />}
        </ValidatedField>
      </div>
      <ValidatedField name="priority" htmlFor={prefix + "-ordem"} label="Prioridade">
        {control => <Input {...control} name="priority" id={prefix + "-ordem"} defaultValue={priority}
          required inputMode="numeric" maxLength={4} />}
      </ValidatedField>
      {([{ name: "entry_type_id", label: "Tipo", items: compatibleTypes },
        { name: "category_id", label: "Categoria", items: compatibleCategories }] as const).map(({ name, label, items }) =>
        <div key={direction + name} className="lg:col-span-2">
          <ValidatedField name={name} htmlFor={prefix + name} label={label}>
            {control => <NativeSelect {...control} id={prefix + name} name={name} className="w-full"
              defaultValue={rule?.direction === direction ? rule[name] ?? "" : ""}>
              <NativeSelectOption value="">Sem sugestão</NativeSelectOption>
              {items.map(item => <NativeSelectOption key={item.id} value={item.id}>{item.name}</NativeSelectOption>)}
            </NativeSelect>}
          </ValidatedField>
        </div>)}
    </div>
  </ActionForm>;
}

export function ClassificationSettings({ book, categories, types }: Options & { book: RuleBook }) {
  const [editing, setEditing] = useState<string>();
  const [notice, setNotice] = useState("");
  const { owner, rules } = book;
  const priorities = new Set(rules.map(rule => rule.priority));
  let next = (rules.at(-1)?.priority ?? 0) + 1;
  if (next > 9999) {
    next = 1;
    while (priorities.has(next)) next++;
  }

  function finish(message: string) {
    setEditing(undefined);
    setNotice(message);
  }

  return <Card id="regras" className="scroll-mt-4 lg:col-span-2">
    <CardHeader><h2 className="text-lg font-semibold">Regras de classificação <FeatureBadge feature="FLX-10" /></h2></CardHeader>
    <CardContent className="space-y-4">
      <p className="text-sm text-muted-foreground">Escolha um tipo, uma categoria ou ambos. A primeira regra compatível, em ordem de prioridade de 1 a 9999, sugere como preencher novos lançamentos e linhas de arquivos importados. Você decide se quer usar a sugestão.</p>
      <Button type="button" variant="outline" onClick={() => { setNotice(""); setEditing(editing === "" ? undefined : ""); }}>
        {editing === "" ? "Cancelar" : "Nova regra"}
      </Button>
      {editing === "" && <RuleEditor owner={owner} categories={categories} types={types} priority={next} onSaved={finish} />}
      <p role="status" className="text-sm">{notice}</p>
      <ol className="space-y-3">
        {rules.map(rule => {
          const { valid, type, category } = availableTargets(rule, categories, types);
          const reference = <><input type="hidden" name="owner" value={owner} /><input type="hidden" name="id" value={rule.id} /></>;
          return <li key={rule.id} className="space-y-3 rounded-lg border p-3 text-sm wrap-anywhere">
            <h3 className="font-medium">Prioridade {rule.priority} · {rule.direction === "income" ? "Receita" : "Despesa"} · {rule.active ? "Ativa" : "Pausada"}</h3>
            <p>Descrição contém “{rule.pattern}”</p>
            <p>{valid ? [type && "Tipo: " + type.name, category && "Categoria: " + category.name].filter(Boolean).join(" · ")
              : "Regra indisponível. Edite para escolher um tipo ou categoria ativos e compatíveis."}</p>
            <div className="flex flex-wrap items-start gap-2">
              <Button type="button" variant="outline" onClick={() => { setNotice(""); setEditing(editing === rule.id ? undefined : rule.id); }}>
                {editing === rule.id ? "Cancelar" : "Editar regra"}
              </Button>
              <ActionForm schema={ruleState} label={rule.active ? "Pausar" : "Reativar"} disabled={!rule.active && !valid} action={setRuleStatus}>
                {reference}<input type="hidden" name="active" value={String(!rule.active)} />
              </ActionForm>
              <ActionForm schema={ruleReference} label="Excluir regra" action={deleteClassificationRule}
                confirm={`Excluir a regra “${rule.pattern}”? Os lançamentos anteriores serão preservados.`}>
                {reference}
              </ActionForm>
            </div>
            {editing === rule.id && <RuleEditor rule={rule} owner={owner} categories={categories} types={types}
              priority={rule.priority} onSaved={finish} />}
          </li>;
        })}
      </ol>
      <BetaCommentForm feature="FLX-10" />
    </CardContent>
  </Card>;
}
