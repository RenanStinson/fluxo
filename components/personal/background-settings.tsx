"use client";

import { useEffect, useRef, useState, useTransition, type ChangeEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { removeBackground, uploadBackground } from "@/lib/personal/actions";
import { prepareBackgroundImage } from "@/lib/personal/background-image";
import { useAppearance } from "./appearance-provider";
import { ConfirmDialog } from "./confirm-dialog";

type Message = { ok: boolean; message: string };
type Preview = { url: string; image: Blob };

export function BackgroundSettings() {
  const { preferences, savedBackgroundUrl, setBackgroundPreview } = useAppearance();
  const [preview, setPreview] = useState<Preview>();
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState<Message>();
  const [pending, startTransition] = useTransition();
  const previewUrl = useRef<string>(undefined);
  const removeButton = useRef<HTMLButtonElement>(null);
  const [confirmingRemoval, setConfirmingRemoval] = useState(false);

  function showPreview(next: Preview | undefined) {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = next?.url;
    setPreview(next);
    setBackgroundPreview(next?.url);
  }

  useEffect(() => () => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    setBackgroundPreview(undefined);
  }, [setBackgroundPreview]);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setMessage(undefined);
    setReading(true);
    try {
      const image = await prepareBackgroundImage(file);
      showPreview({ url: URL.createObjectURL(image), image });
    } catch {
      setMessage({ ok: false, message: "Não foi possível ler esta imagem. Escolha uma foto em JPG, PNG, WebP ou outro formato aceito pelo navegador." });
    } finally {
      setReading(false);
      input.value = "";
    }
  }

  function apply() {
    if (!preview || pending) return;
    const form = new FormData();
    form.set("image", new File([preview.image], "background.jpg", { type: "image/jpeg" }));
    startTransition(async () => {
      const result = await uploadBackground(form);
      startTransition(() => {
        setMessage(result.ok ? { ok: true, message: "Imagem aplicada como fundo." } : result);
        if (result.ok) showPreview(undefined);
      });
    });
  }

  function remove() {
    if (pending) return;
    startTransition(async () => {
      const result = await removeBackground();
      startTransition(() => setMessage(result.ok ? { ok: true, message: "Imagem removida. O fundo padrão foi restaurado." } : result));
    });
  }

  const shown = preview?.url ?? savedBackgroundUrl;
  const busy = pending || reading;

  return (
    <div className="space-y-3" aria-busy={busy}>
      <h3 className="font-semibold">Imagem de fundo</h3>
      <figure className="space-y-1.5">
        <div className="relative grid aspect-video place-items-center overflow-hidden rounded-lg border bg-background bg-cover bg-center"
          style={shown ? { backgroundImage: `url("${shown}")` } : undefined}>
          {shown && <div aria-hidden="true" className="absolute inset-0" style={{ background: "var(--workspace-image-overlay)" }} />}
          <div className="relative rounded-lg border px-4 py-3 text-sm shadow-sm"
            style={{ backgroundColor: `color-mix(in srgb, var(--card) ${preferences.card_opacity}%, transparent)` }}>
            <p className="text-muted-foreground">Saldo do mês</p>
            <p className="text-lg font-semibold">R$ 1.860,00</p>
          </div>
        </div>
        <figcaption className="text-sm text-muted-foreground">
          {preview ? "Prévia da nova imagem. A página também mostra o resultado até você aplicar ou cancelar."
            : savedBackgroundUrl ? "Imagem de fundo atual." : "Nenhuma imagem. O fundo padrão do tema está em uso."}
        </figcaption>
      </figure>

      <div className="space-y-1.5">
        <Label htmlFor="background">{savedBackgroundUrl || preview ? "Trocar imagem" : "Escolher imagem"}</Label>
        <Input id="background" type="file" accept="image/*" onChange={choose} disabled={busy}
          aria-describedby="background-hint" />
        <p id="background-hint" className="text-sm text-muted-foreground">
          Da galeria ou do dispositivo. A imagem é ajustada automaticamente para até 2 MB.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {preview && <>
          <Button type="button" size="sm" onClick={apply} disabled={busy}>{pending ? "Aplicando…" : "Aplicar como fundo"}</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => { showPreview(undefined); setMessage(undefined); }}
            disabled={pending}>Cancelar</Button>
        </>}
        {!preview && savedBackgroundUrl && <Button ref={removeButton} type="button" size="sm" variant="destructive"
          onClick={() => setConfirmingRemoval(true)} disabled={busy}>
          {pending ? "Removendo…" : "Remover imagem"}
        </Button>}
      </div>
      <ConfirmDialog open={confirmingRemoval} onOpenChange={setConfirmingRemoval} title="Remover imagem de fundo?"
        description="A imagem será apagada e o fundo padrão do tema volta a ser usado." confirmLabel="Remover imagem"
        returnFocus={removeButton} onConfirm={() => { setConfirmingRemoval(false); remove(); }} />

      <div aria-live="polite">
        {(reading || message?.message) && <Alert role="presentation" variant={message?.ok === false && !reading ? "destructive" : "default"}>
          <AlertDescription>{reading ? "Preparando a imagem…" : message?.message}</AlertDescription>
        </Alert>}
      </div>
    </div>
  );
}
