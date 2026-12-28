// A etapa é compartilhada pelos acessos e pela tela de cada recurso.
type ReleaseStage = "backlog" | "development" | "beta" | "stable" | "suspended";

export const featureReleases = {
  "FLX-00": "development",
  "FLX-01": "backlog",
  "FLX-02": "backlog",
  "FLX-03": "backlog",
  "FLX-04": "backlog",
  "FLX-05": "backlog",
  "FLX-06": "backlog",
  "FLX-07": "backlog",
  "FLX-08": "backlog",
  "FLX-09": "backlog",
  "FLX-10": "backlog",
  "FLX-11": "backlog",
  "FLX-12": "backlog",
  "FLX-13": "backlog",
  "FLX-14": "backlog",
  "FLX-15": "backlog",
} as const satisfies Record<string, ReleaseStage>;

export type FeatureId = keyof typeof featureReleases;

export function featureStage(id: FeatureId): ReleaseStage {
  return featureReleases[id];
}
