"use server";

import { revalidatePath } from "next/cache";
import { getContext } from "@/lib/auth";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { ProjectStatus } from "@/generated/prisma/client";

const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).optional(),
  color: z.string().trim().optional(),
});

export async function createProject(formData: FormData) {
  const ctx = await getContext({ privateOnly: true });
  const { db } = ctx;
  const parsed = createProjectSchema.parse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    color: formData.get("color") || undefined,
  });

  const project = await db.project.create({
    data: {
      name: parsed.name,
      description: parsed.description,
      color: parsed.color || undefined,
    },
  });

  await logActivity(ctx, {
    type: "project.created",
    title: `Projeto criado: ${project.name}`,
    entityType: "project",
    entityId: project.id,
    projectId: project.id,
  });

  revalidatePath("/projetos");
  revalidatePath("/");
  return project;
}

export async function updateProjectStatus(projectId: string, status: ProjectStatus) {
  const ctx = await getContext({ privateOnly: true });
  const { db } = ctx;
  const project = await db.project.update({
    where: { id: projectId },
    data: { status, completedAt: status === ProjectStatus.COMPLETED ? new Date() : null },
  });

  await logActivity(ctx, {
    type: "project.updated",
    title: `Projeto "${project.name}" marcado como ${status.toLowerCase()}`,
    entityType: "project",
    entityId: project.id,
    projectId: project.id,
  });

  revalidatePath("/projetos");
  revalidatePath(`/projetos/${projectId}`);
  revalidatePath("/");
  return project;
}

export async function deleteProject(projectId: string) {
  const ctx = await getContext({ privateOnly: true });
  const { db } = ctx;
  const project = await db.project.findUniqueOrThrow({ where: { id: projectId } });

  // Tasks, deadlines, integrations and knowledge items linked to this
  // project are kept — they just lose the project reference (FK is
  // ON DELETE SET NULL) instead of being destroyed along with it.
  await logActivity(ctx, {
    type: "project.deleted",
    title: `Projeto excluído: ${project.name}`,
    entityType: "project",
  });

  await db.project.delete({ where: { id: projectId } });

  revalidatePath("/projetos");
  revalidatePath("/");
}
