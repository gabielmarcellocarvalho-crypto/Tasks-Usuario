import { cache } from "react";
import { getContext } from "@/lib/auth";

/**
 * Conhecimento and Biblioteca live in the Central. Their private pages only
 * exist while someone still has old items there to move or remove.
 */
export const getLeftovers = cache(async (): Promise<string[]> => {
  const { db, central } = await getContext();
  if (central) return [];
  const [components, knowledge] = await Promise.all([
    db.component.count(),
    db.knowledgeItem.count(),
  ]);
  return [...(components ? ["/biblioteca"] : []), ...(knowledge ? ["/conhecimento"] : [])];
});
