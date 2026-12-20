import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function NotFound() {
  return <main className="m-auto w-full max-w-md p-4">
    <Card>
      <CardHeader><h1 className="text-xl font-semibold">Página não encontrada</h1></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">O endereço pode ter mudado ou não existir mais.</p>
        <div className="flex flex-wrap gap-2">
          <Button asChild><Link href="/dashboard">Ir para o meu espaço</Link></Button>
          <Button asChild variant="outline"><Link href="/">Página inicial</Link></Button>
        </div>
      </CardContent>
    </Card>
  </main>;
}
