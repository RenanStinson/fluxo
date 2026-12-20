"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function PersonalPageError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;
  return (
    <Card role="alert">
      <CardHeader><h2 className="text-lg font-semibold">Não foi possível carregar esta tela</h2></CardHeader>
      <CardContent className="space-y-4">
        <Alert variant="destructive">
          <AlertDescription>
            Seus dados continuam salvos. Verifique a conexão e tente de novo. Se o problema continuar, volte ao início.
          </AlertDescription>
        </Alert>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => retry()}><RotateCcw aria-hidden="true" /> Tentar novamente</Button>
          <Button asChild variant="outline"><Link href="/dashboard">Voltar ao início</Link></Button>
        </div>
        {digest && <p className="text-xs text-muted-foreground">Código do erro: {digest}</p>}
      </CardContent>
    </Card>
  );
}
