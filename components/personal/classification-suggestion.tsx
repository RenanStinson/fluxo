import { FeatureBadge } from "@/components/feature-badge";
import { Button } from "@/components/ui/button";
import { suggestionDetails, type Suggestion } from "@/lib/personal/classification";

export function ClassificationSuggestion({ item, direction, applied, dismissed, onToggle, onDismiss }: {
  item: Suggestion;
  direction: string;
  applied: boolean;
  dismissed?: boolean;
  onToggle: () => void;
  onDismiss?: () => void;
}) {
  return <div className="space-y-2 rounded-xl border bg-muted/50 p-3 text-sm">
    <div role="status" className="wrap-anywhere">
      <p className="font-medium">{applied ? "Sugestão aplicada" : "Sugestão de classificação"} <FeatureBadge feature="FLX-10" /></p>
      <p>Prioridade {item.priority} · {direction === "income" ? "Receita" : "Despesa"} · Descrição contém “{item.pattern}”</p>
      {!dismissed && <p>{suggestionDetails(item)}</p>}
    </div>
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" onClick={onToggle} className="min-h-11">
        {dismissed ? "Rever sugestão" : applied ? "Desfazer sugestão" : "Usar sugestão"}
      </Button>
      {onDismiss && !applied && !dismissed && <Button type="button" variant="ghost" onClick={onDismiss} className="min-h-11">Ignorar</Button>}
    </div>
  </div>;
}
