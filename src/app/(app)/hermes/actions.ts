"use server";

import { revalidatePath } from "next/cache";
import { getContext } from "@/lib/auth";
import { z } from "zod";
import { generateToken, hashToken } from "@/lib/api-auth";

const createClientSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export async function createApiClient(name: string) {
  const { db } = await getContext({ privateOnly: true });
  createClientSchema.parse({ name });
  const token = generateToken();

  await db.apiClient.create({
    data: { name, tokenHash: hashToken(token) },
  });

  revalidatePath("/hermes");
  return { token };
}

export async function revokeApiClient(id: string) {
  const { db } = await getContext({ privateOnly: true });
  await db.apiClient.update({ where: { id }, data: { active: false } });
  revalidatePath("/hermes");
}
