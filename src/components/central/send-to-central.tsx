"use client";

import { useState, useTransition } from "react";
import { Check, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SendToCentral({ send }: { send: () => Promise<void> }) {
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      size="sm"
      className="gap-1.5"
      disabled={pending || sent}
      onClick={() =>
        startTransition(async () => {
          await send();
          setSent(true);
        })
      }
    >
      {sent ? <Check className="size-3.5" /> : <Share2 className="size-3.5" />}
      {sent ? "Copiado para a Central" : pending ? "Enviando…" : "Enviar para a Central"}
    </Button>
  );
}
