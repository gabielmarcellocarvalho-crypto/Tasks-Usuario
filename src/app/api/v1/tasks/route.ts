import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { apiUnauthorized, authenticateApiRequest } from "@/lib/api-auth";
import { badRequest } from "@/lib/api-response";
import { TaskPriority, TaskStatus } from "@/generated/prisma/client";
import { dueToday, parseDueDate } from "@/lib/format";

// GET /api/v1/tasks?status=&overdue=1&today=1&projectId=
export async function GET(req: NextRequest) {
  const ctx = await authenticateApiRequest(req);
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const { searchParams } = req.nextUrl;
  const status = searchParams.get("status") as TaskStatus | null;
  const projectId = searchParams.get("projectId");
  const overdue = searchParams.get("overdue") === "1";
  const today = searchParams.get("today") === "1";

  const { start, end } = dueToday();
  const tasks = await db.task.findMany({
    where: {
      status: status ?? undefined,
      projectId: projectId ?? undefined,
      ...(overdue ? { dueDate: { lt: start }, status: { not: "DONE" } } : {}),
      ...(today ? { dueDate: { gte: start, lte: end } } : {}),
    },
    orderBy: [{ priority: "desc" }, { dueDate: "asc" }],
    include: { project: { select: { id: true, name: true } } },
    take: 200,
  });

  return NextResponse.json({ tasks });
}

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).optional(),
  projectId: z.string().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  dueDate: z.string().optional(),
  dueTime: z.string().optional(),
});

// POST /api/v1/tasks — used by Hermes to create tasks from chat commands.
export async function POST(req: NextRequest) {
  const ctx = await authenticateApiRequest(req);
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  const dueDate = parsed.data.dueDate ? parseDueDate(parsed.data.dueDate) : undefined;
  if (dueDate === null) return badRequest("dueDate inválida. Use AAAA-MM-DD.");

  const task = await db.task.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      projectId: parsed.data.projectId,
      priority: parsed.data.priority,
      status: parsed.data.status,
      dueDate,
      dueTime: parsed.data.dueTime,
    },
  });

  await logActivity(ctx, {
    type: "task.created",
    title: `Tarefa criada via Hermes: ${task.title}`,
    entityType: "task",
    entityId: task.id,
    projectId: task.projectId,
    taskId: task.id,
  });

  return NextResponse.json({ task }, { status: 201 });
}
