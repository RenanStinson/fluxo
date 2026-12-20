"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Submit button of a server-action form: shows progress and blocks repeated clicks while it runs. */
export function PendingButton({ children, pendingLabel, ...props }: ComponentProps<typeof Button> & { pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} aria-busy={pending} {...props}>
      {pending ? <><LoaderCircle aria-hidden="true" className="animate-spin" />{pendingLabel}</> : children}
    </Button>
  );
}
