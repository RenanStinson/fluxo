"use client";

import { Button } from "@/components/ui/button";
import "./globals.css";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth">
      <body className="flex min-h-dvh items-center justify-center p-4">
        <title>Fluxo · Erro</title>
        <main role="alert" className="w-full max-w-md space-y-3 rounded-xl border bg-card p-6">
          <h1 className="text-xl font-semibold">O Fluxo encontrou um problema</h1>
          <p className="text-sm text-muted-foreground">Seus dados continuam salvos. Tente carregar a página de novo.</p>
          <Button type="button" className="min-h-10" onClick={() => retry()}>Tentar novamente</Button>
        </main>
      </body>
    </html>
  );
}
