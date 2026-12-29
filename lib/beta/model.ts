import { z } from "zod";
import { featureStage, type FeatureId } from "../feature-releases.ts";

// Only registered pilots can receive feedback. The release stage alone never grants access.
const pilots = {
  "FLX-01": "Comentários sobre recursos em teste",
} satisfies Partial<Record<FeatureId, string>>;

export const pilotInput = z.enum(Object.keys(pilots) as (keyof typeof pilots)[]);
export type PilotId = z.infer<typeof pilotInput>;

export function activePilot(value: unknown, invited: boolean) {
  const id = pilotInput.safeParse(value);
  if (!id.success || !invited || featureStage(id.data) !== "beta") return null;
  return { id: id.data, title: pilots[id.data] };
}

export const commentInput = z.object({
  body: z.string().trim().min(1, "Escreva um comentário antes de conferir.")
    .max(500, "Use até 500 caracteres no comentário."),
});
