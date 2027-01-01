"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { getContext } from "@/lib/auth";
import { initialData } from "@/lib/board";
import { BoardKind } from "@/generated/prisma/client";

const titleSchema = z.string().trim().min(1).max(120);

export async function createBoard(formData: FormData) {
  const ctx = await getContext({ privateOnly: true });
  const title = titleSchema.parse(formData.get("title"));
  const kind = z.nativeEnum(BoardKind).parse(formData.get("kind"));
  const board = await ctx.db.board.create({
    data: { title, kind, data: JSON.stringify(initialData(kind, title)) },
  });
  await logActivity(ctx, {
    type: "board.created",
    title: `Brainstorming criado: ${title}`,
    entityType: "board",
    entityId: board.id,
  });
  revalidatePath("/brainstorming");
  redirect(`/brainstorming/${board.id}`);
}

export async function renameBoard(id: string, title: string) {
  const { db } = await getContext({ privateOnly: true });
  await db.board.update({ where: { id }, data: { title: titleSchema.parse(title) } });
  revalidatePath("/brainstorming");
}

export async function duplicateBoard(id: string) {
  const { db } = await getContext({ privateOnly: true });
  const { title, kind, data } = await db.board.findUniqueOrThrow({ where: { id } });
  await db.board.create({ data: { title: `${title.slice(0, 110)} (cópia)`, kind, data } });
  revalidatePath("/brainstorming");
}

export async function deleteBoard(id: string) {
  const { db } = await getContext({ privateOnly: true });
  await db.board.delete({ where: { id } });
  revalidatePath("/brainstorming");
}
