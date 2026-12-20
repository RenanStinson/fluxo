"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return <main className="m-auto max-w-md p-4">
    <Card>
      <CardHeader><h1 className="text-xl font-semibold">Não foi possível carregar seu espaço</h1></CardHeader>
      <CardContent><Button onClick={reset}>Tentar novamente</Button></CardContent>
    </Card>
  </main>;
}
