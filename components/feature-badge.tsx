import { featureStage, type FeatureId } from "../lib/feature-releases.ts";
import { Badge } from "./ui/badge.tsx";

export function FeatureBadge({ feature }: { feature?: FeatureId }) {
  if (!feature || featureStage(feature) !== "beta") return null;

  return <Badge variant="secondary" className="align-middle" data-feature={feature}>
    Beta<span className="sr-only"> em teste</span>
  </Badge>;
}
