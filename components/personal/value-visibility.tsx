import { Eye, EyeOff } from "lucide-react";
import { setDashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
import { PendingButton } from "./pending-button";

export function ValueVisibility({ hidden, className }: { hidden: boolean; className?: string }) {
  const label = hidden ? "Exibir valores" : "Ocultar valores";
  return <form action={setDashboardValuesHidden.bind(null, !hidden)}>
    <PendingButton variant="ghost" size="icon" pendingLabel="" aria-label={label} title={label} className={className}>
      {hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
    </PendingButton>
  </form>;
}
