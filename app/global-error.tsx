"use client";

import "./globals.css";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh items-center justify-center p-4">
        <title>Fluxo · Erro</title>
        <main role="alert" className="w-full max-w-md space-y-3 rounded-xl border bg-card p-6">
          <h1 className="text-xl font-semibold">O Fluxo encontrou um problema</h1>
          <p className="text-sm text-muted-foreground">Seus dados continuam salvos. Tente carregar a página de novo.</p>
          <button type="button" onClick={() => retry()}
            className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring">
            Tentar novamente
          </button>
        </main>
      </body>
    </html>
  );
}
