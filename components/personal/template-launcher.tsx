"use client";

import { useId, useState } from "react";
import { ChevronDown, Files, X } from "lucide-react";
import { FeatureBadge } from "@/components/feature-badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { deleteEntryTemplate } from "@/lib/personal/actions";
import { templateReference, type Category, type EntryTemplate, type EntryType } from "@/lib/personal/model";
import { templateDraft } from "@/lib/personal/templates";
import { ActionForm } from "./action-form";
import { BetaCommentForm } from "./beta-comment-form";
import type { RuleBook } from "@/lib/personal/classification";
import { EntryForm } from "./entry-form";

export function TemplateLauncher({ ruleBook, templates, owner, categories, types, month }: {
  templates: EntryTemplate[];
  owner: string;
  categories: Category[];
  types: EntryType[];
  ruleBook?: RuleBook;
  month: string;
}) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const [choice, setChoice] = useState("");
  const [active, setActive] = useState("");
  const [notice, setNotice] = useState("");
  const items = templates.map(item => templateDraft(item, categories, types));
  const selected = items.find(item => item.draft.id === choice);
  const using = items.find(item => item.draft.id === active);

  function finish(message: string) {
    setActive("");
    setExpanded(false);
    setChoice("");
    setNotice(message);
  }

  return <>
    <Collapsible open={expanded} onOpenChange={setExpanded} className="rounded-2xl border bg-card/90 p-3">
      <CollapsibleTrigger asChild>
        <Button type="button" variant="ghost" className="min-h-11 w-full justify-start">
          <Files aria-hidden="true" />Modelos <FeatureBadge feature="FLX-08" />
          <ChevronDown aria-hidden="true" className="ml-auto" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-3 px-1 pt-2">
        {!using && <p className="text-sm text-muted-foreground">
          Preencha o lançamento e use “Salvar como modelo”. A descrição, a natureza, o tipo, a categoria e a modalidade ficam salvos para o próximo uso.
        </p>}
        {!templates.length ? <p className="text-sm">Você ainda não tem modelos.</p> : !using && <>
          <Field>
            <FieldLabel htmlFor={id}>Modelos salvos</FieldLabel>
            <NativeSelect id={id} value={selected ? choice : ""} className="h-11 w-full"
              onChange={event => setChoice(event.target.value)}>
              <NativeSelectOption value="">Selecione um modelo</NativeSelectOption>
              {items.map(({ draft, label }) => <NativeSelectOption key={draft.id} value={draft.id}>{label}</NativeSelectOption>)}
            </NativeSelect>
          </Field>
          {selected && <div className="flex flex-col gap-2">
            <p className="text-sm wrap-anywhere">{selected.label}</p>
            <div className="flex flex-wrap items-start gap-2">
              <Button type="button" className="min-h-11" onClick={() => { setNotice(""); setActive(choice); setExpanded(false); }}>
                Usar modelo
              </Button>
              <ActionForm key={choice} label="Excluir modelo" schema={templateReference}
                confirm={`Excluir o modelo “${selected.draft.description}”? Os lançamentos já registrados serão preservados.`}
                action={async form => {
                  const result = await deleteEntryTemplate(form);
                  if (result.ok) finish(result.message);
                  return result;
                }}>
                <input type="hidden" name="id" value={choice} />
                <input type="hidden" name="owner" value={owner} />
              </ActionForm>
            </div>
          </div>}
        </>}
        <Collapsible>
          <CollapsibleTrigger asChild><Button type="button" variant="link">Comentar sobre os modelos</Button></CollapsibleTrigger>
          <CollapsibleContent><BetaCommentForm feature="FLX-08" /></CollapsibleContent>
        </Collapsible>
      </CollapsibleContent>
    </Collapsible>
    <p role="status" className={notice ? "rounded-xl border bg-card p-3 text-sm" : "sr-only"}>{notice}</p>
    {using && <>
      <section aria-label="Modelo em uso" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-medium wrap-anywhere">Modelo: {using.draft.description}</h3>
          <Button type="button" variant="outline" className="min-h-11" onClick={() => finish("Uso do modelo cancelado.")}>
            <X aria-hidden="true" /> Cancelar
          </Button>
        </div>
        <p role="status" className="text-sm">Informe o valor e a competência. Você pode editar os campos sem mudar o modelo.</p>
        {using.warnings.length > 0 && <p role="alert" className="text-sm text-destructive">
          {using.warnings.join(" ")} Deixamos os campos correspondentes em branco. Escolha outra opção ou continue sem classificação.
        </p>}
      </section>
      <EntryForm ruleBook={ruleBook} key={using.draft.id} categories={categories} types={types} month={month} hero
        templateOwner={owner} template={using.draft} onSaved={finish} />
    </>}
    <div hidden={Boolean(using)}>
      <EntryForm ruleBook={ruleBook} categories={categories} types={types} month={month} hero templateOwner={owner} />
    </div>
  </>;
}
