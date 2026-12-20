"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return <main className="m-auto w-full max-w-md p-4">
    <Card role="alert">
      <CardHeader><h1 className="text-xl font-semibold">Não foi possível carregar seu espaço</h1></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">Seus dados continuam salvos. Tente novamente em instantes.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => retry()}>Tentar novamente</Button>
          <Button asChild variant="outline"><Link href="/">Página inicial</Link></Button>
        </div>
      </CardContent>
    </Card>
  </main>;
}
