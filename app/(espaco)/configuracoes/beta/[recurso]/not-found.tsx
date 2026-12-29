import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function PilotUnavailable() {
  return <Card>
    <CardHeader><h2 className="text-lg font-semibold">Recurso indisponível para esta conta</h2></CardHeader>
    <CardContent>
      <Button variant="outline" asChild><Link href="/configuracoes">Voltar às configurações</Link></Button>
    </CardContent>
  </Card>;
}
