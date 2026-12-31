"use server";

import { revalidatePath } from "next/cache";
import { getContext } from "@/lib/auth";

export async function markNotificationRead(id: string) {
  const { db } = await getContext();
  await db.notification.update({ where: { id }, data: { read: true } });
  revalidatePath("/", "layout");
}

export async function markAllNotificationsRead() {
  const { db } = await getContext();
  await db.notification.updateMany({ where: { read: false }, data: { read: true } });
  revalidatePath("/", "layout");
}
