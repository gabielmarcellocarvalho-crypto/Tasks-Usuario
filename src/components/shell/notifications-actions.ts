"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function markNotificationRead(id: string) {
  await requireUser();
  await db.notification.update({ where: { id }, data: { read: true } });
  revalidatePath("/", "layout");
}

export async function markAllNotificationsRead() {
  await requireUser();
  await db.notification.updateMany({ where: { read: false }, data: { read: true } });
  revalidatePath("/", "layout");
}
