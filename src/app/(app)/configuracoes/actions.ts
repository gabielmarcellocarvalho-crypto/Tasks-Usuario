"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { resetDatabase, seedDemoData } from "@/lib/seed";

export async function resetDemoData() {
  await requireUser();
  await resetDatabase();
  await seedDemoData();
  revalidatePath("/", "layout");
}

export async function wipeAllData() {
  await requireUser();
  await resetDatabase();
  revalidatePath("/", "layout");
}
