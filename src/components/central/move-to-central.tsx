"use client";

import { useTransition } from "react";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MoveToCentral({ move }: { move: () => Promise<void> }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      size="sm"
      className="gap-1.5"
      disabled={pending}
      onClick={() => startTransition(move)}
    >
      <Share2 className="size-3.5" />
      {pending ? "Movendo…" : "Mover para a Central"}
    </Button>
  );
}
