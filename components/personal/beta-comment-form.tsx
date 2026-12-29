"use client";

import { useId } from "react";
import { Textarea } from "@/components/ui/textarea";
import { FieldDescription } from "@/components/ui/field";
import { sendBetaComment } from "@/lib/beta/actions";
import { commentInput, type CommentFeature } from "@/lib/beta/model";
import { ActionForm } from "./action-form";
import { ValidatedField } from "./form-errors";

export function BetaCommentForm({ feature }: { feature: CommentFeature }) {
  const id = useId();
  return <ActionForm action={sendBetaComment.bind(null, feature)} schema={commentInput} reset
    label="Conferir comentário" confirm={{ previewField: "body", submitLabel: "Enviar comentário" }}>
    <ValidatedField name="body" label="Seu comentário" htmlFor={id} description={id + "-hint"}>
      {(control) => <Textarea {...control} id={id} name="body" required maxLength={500} className="min-h-32"
        placeholder="O que funcionou bem ou poderia melhorar?" />}
    </ValidatedField>
    <FieldDescription id={id + "-hint"}>A equipe do Fluxo recebe seu texto com a identificação da conta. Use até 500 caracteres e evite dados bancários ou valores pessoais.</FieldDescription>
  </ActionForm>;
}
