"use client";

import { useId, useState } from "react";
import { ChevronDown, CircleCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { replaceCategory, saveCategory, setCategoryStatus } from "@/lib/personal/actions";
import { categoryIcons, categoryInput, categoryUsages, type Category } from "@/lib/personal/model";
import { ActionForm } from "./action-form";
import { FieldMessage, useFieldError } from "./form-errors";
import { CategoryMark } from "./category-mark";
import { DeleteForm } from "./financial-forms";

const defaultColor = "#19654c";
type Notice = (message: string) => void;

function CategoryForm({ category, onSaved }: { category?: Category; onSaved: Notice }) {
  const prefix = useId();
  const [color, setColor] = useState(category?.color ?? defaultColor);
  const [icon, setIcon] = useState<Category["icon"]>(category?.icon ?? "other");
  return <ActionForm action={async (form) => {
    const result = await saveCategory(form);
    if (!result.ok) return result;
    if (!category) {
      setColor(defaultColor);
      setIcon("other");
    }
    onSaved(result.message);
    return { ...result, message: "" };
  }} label={category ? "Salvar categoria" : "Adicionar categoria"} reset={!category} schema={categoryInput}>
    {category && <input type="hidden" name="id" value={category.id} />}
    <CategoryFields prefix={prefix} category={category} color={color} onColorChange={setColor} icon={icon} onIconChange={setIcon} />
  </ActionForm>;
}

function CategoryFields({ prefix, category, color, onColorChange, icon, onIconChange }: {
  prefix: string; category?: Category; color: string; onColorChange: (value: string) => void;
  icon: Category["icon"]; onIconChange: (value: Category["icon"]) => void;
}) {
  const name = useFieldError("name");
  const usage = useFieldError("usage_scope");
  const colorField = useFieldError("color");
  const iconField = useFieldError("icon");
  return <>
    <Field data-invalid={name.invalid || undefined}>
      <FieldLabel htmlFor={prefix + "-name"}>Nome da categoria</FieldLabel>
      <Input id={prefix + "-name"} name="name" defaultValue={category?.name} maxLength={72} required {...name.control} />
      <FieldMessage name="name" />
    </Field>
    <Field data-invalid={usage.invalid || undefined}>
      <FieldLabel htmlFor={prefix + "-usage"}>Utilização</FieldLabel>
      <NativeSelect id={prefix + "-usage"} name="usage_scope" defaultValue={category?.usage_scope ?? "expense"} required {...usage.control}>
        {Object.entries(categoryUsages).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
      </NativeSelect>
      <FieldMessage name="usage_scope" />
    </Field>
    <div className="flex flex-wrap items-end gap-3">
      <Field data-invalid={colorField.invalid || undefined} className="w-auto">
        <FieldLabel htmlFor={prefix + "-color"}>Cor</FieldLabel>
        <Input id={prefix + "-color"} name="color" type="color" value={color}
          onChange={(event) => onColorChange(event.target.value)} className="w-16" {...colorField.control} />
      </Field>
      <Field data-invalid={iconField.invalid || undefined} className="w-auto min-w-0">
        <FieldLabel htmlFor={prefix + "-icon"}>Ícone</FieldLabel>
        <NativeSelect id={prefix + "-icon"} name="icon" value={icon} {...iconField.control}
          onChange={(event) => onIconChange(event.target.value as Category["icon"])}>
          {Object.entries(categoryIcons).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
        </NativeSelect>
      </Field>
      <div className="pb-1.5"><CategoryMark category={{ color, icon }} /></div>
    </div>
    <FieldMessage name="color" />
    <FieldMessage name="icon" />
  </>;
}

function CategoryReplacement({ category, categories, onSaved }: {
  category: Category; categories: Category[]; onSaved: Notice;
}) {
  const prefix = useId();
  const [target, setTarget] = useState("");
  const options = categories.filter((item) => item.id !== category.id && item.active);
  if (!options.length) return null;
  const replacement = options.find((option) => option.id === target);
  return <Collapsible className="group/replace border-t pt-3">
    <CollapsibleTrigger asChild>
      <Button type="button" variant="link" size="sm" className="h-auto min-h-10 px-0">
        Substituir categoria <ChevronDown aria-hidden="true" className="transition-transform group-data-[state=open]/replace:rotate-180" />
      </Button>
    </CollapsibleTrigger>
    <CollapsibleContent className="mt-2 [&_[data-slot=native-select-wrapper]]:w-full">
      <ActionForm action={async (form) => {
        const result = await replaceCategory(form);
        if (result.ok) onSaved(result.message);
        return result;
      }} label="Substituir e excluir" disabled={!replacement}
        confirm={`Transferir os vínculos de ${category.name} para ${replacement?.name ?? "a categoria selecionada"} e excluir ${category.name}? Os valores serão preservados.`}>
        <input type="hidden" name="id" value={category.id} />
        <div className="space-y-1.5">
          <Label htmlFor={prefix + "-replacement"}>Categoria substituta</Label>
          <NativeSelect id={prefix + "-replacement"} name="replacement" value={target}
            onChange={(event) => setTarget(event.target.value)} aria-describedby={prefix + "-hint"} required>
            <NativeSelectOption value="" disabled>Selecione a substituta</NativeSelectOption>
            {options.map((item) => <NativeSelectOption key={item.id} value={item.id}>
              {item.name} ({categoryUsages[item.usage_scope]})
            </NativeSelectOption>)}
          </NativeSelect>
          <p id={prefix + "-hint"} className="text-sm text-muted-foreground">Escolha uma categoria compatível com as movimentações vinculadas.</p>
        </div>
      </ActionForm>
    </CollapsibleContent>
  </Collapsible>;
}

export function CategorySettings({ categories }: { categories: Category[] }) {
  const [notice, setNotice] = useState("");
  return <Card id="categorias" className="scroll-mt-4 lg:col-span-2">
    <CardHeader><h2 className="text-lg font-semibold">Categorias</h2></CardHeader>
    <CardContent className="space-y-5">
      <div className="max-w-sm"><CategoryForm onSaved={setNotice} /></div>
      <div role="status">{notice && <Alert role="presentation"><CircleCheck aria-hidden="true" /><AlertDescription>{notice}</AlertDescription></Alert>}</div>
      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(categoryUsages).map(([usage, heading]) => {
          const items = categories.filter((item) => item.usage_scope === usage);
          return <section key={usage} className="min-w-0 space-y-2" aria-labelledby={`categorias-${usage}`}>
            <h3 id={`categorias-${usage}`} className="font-semibold">{heading}</h3>
            {!items.length && <p className="text-sm text-muted-foreground">Nenhuma categoria cadastrada.</p>}
            {items.map((item) => <Collapsible key={item.id} className="group rounded-md border">
              <CollapsibleTrigger asChild>
                <Button type="button" variant="ghost" className="h-auto min-h-11 w-full justify-start gap-2 rounded-md px-3 py-2 text-left font-normal whitespace-normal">
                  <CategoryMark category={item} />
                  <span className="min-w-0 flex-1 break-words font-medium">{item.name}</span>
                  {!item.active && <Badge variant="outline" className="text-muted-foreground">Desativada</Badge>}
                  <ChevronDown className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-3 border-t p-3">
                <CategoryForm key={`${item.name}:${item.usage_scope}:${item.color}:${item.icon}`} category={item} onSaved={setNotice} />
                <div className="flex flex-wrap items-start gap-3">
                  <ActionForm action={async (form) => {
                    const result = await setCategoryStatus(form);
                    if (result.ok) setNotice(result.message);
                    return result.ok ? { ...result, message: "" } : result;
                  }} label={item.active ? "Desativar" : "Ativar"}>
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="active" value={String(!item.active)} />
                  </ActionForm>
                  <DeleteForm id={item.id} kind="category" label="Excluir categoria" onSaved={setNotice}
                    confirm={`Excluir a categoria ${item.name}?`} />
                </div>
                <CategoryReplacement category={item} categories={categories} onSaved={setNotice} />
              </CollapsibleContent>
            </Collapsible>)}
          </section>;
        })}
      </div>
    </CardContent>
  </Card>;
}
