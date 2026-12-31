import type { SpaceDb } from "@/lib/db";

// Full pages and templates routinely run past 100k characters; the old 50k
// cap rejected them with a raw ZodError. The ceiling now exists only to keep a
// runaway paste from reaching Postgres, and it is reported as a readable
// message instead of a thrown error.
export const MAX_CODE_CHARS = 2_000_000;

/**
 * Bumping the version instead of overwriting keeps the code history intact
 * (spec section 26) — every save with changed code is a new, retrievable
 * version rather than a silent overwrite.
 */
export async function saveCodeVersion(
  db: SpaceDb,
  componentId: string,
  code: string,
  language?: string,
) {
  const current = await db.componentVersion.findFirst({ where: { componentId, isCurrent: true } });
  if (current?.code === code) return;

  const version = current ? ((parseFloat(current.version) || 0) + 1).toFixed(1) : "1.0";
  await db.$transaction([
    db.componentVersion.updateMany({
      where: { componentId, isCurrent: true },
      data: { isCurrent: false },
    }),
    db.componentVersion.create({
      data: {
        componentId,
        version,
        code,
        language: language ?? current?.language,
        isCurrent: true,
      },
    }),
  ]);
}
