import { z } from "zod";
import { featureStage, type FeatureId } from "../feature-releases.ts";

const features = {
  "FLX-01": "Enviar comentário",
  "FLX-02": "Compromissos futuros",
  "FLX-03": "Projeção mensal",
  "FLX-04": "Simular compra",
  "FLX-05": "Exportar CSV",
  "FLX-06": "Conferência do mês",
  "FLX-07": "Resumo de fechamento",
  "FLX-08": "Modelos de lançamento",
  "FLX-09": "Importar CSV",
  "FLX-10": "Regras de classificação",
  "FLX-11": "Importar OFX",
  "FLX-13": "Metas de reserva",
} satisfies Partial<Record<FeatureId, string>>;

const featureInput = z.enum(Object.keys(features) as (keyof typeof features)[]);
export type CommentFeature = z.infer<typeof featureInput>;

export function featureTitle(value: unknown) {
  const id = featureInput.safeParse(value);
  return id.success ? features[id.data] : null;
}

export function releasedFeature(value: unknown) {
  const id = featureInput.safeParse(value);
  if (!id.success) return null;
  const stage = featureStage(id.data);
  if (stage !== "beta" && stage !== "stable") return null;
  return { id: id.data, title: features[id.data] };
}

export const commentInput = z.object({
  body: z.string().trim().min(1, "Escreva um comentário antes de conferir.")
    .max(500, "Use até 500 caracteres no comentário."),
});
