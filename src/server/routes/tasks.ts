import { zValidator } from "@hono/zod-validator";
import { and, asc, desc, eq, ilike, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "@/db";
import { boards, tasks } from "@/db/schema";
import { apiErrorResponseSchema } from "@/schemas/common";
import {
  createTaskSchema,
  deleteTaskResponseSchema,
  taskParamsSchema,
  taskQuerySchema,
  taskResponseSchema,
  tasksListResponseSchema,
  updateTaskSchema,
} from "@/schemas/task";
import {
  type AuthEnv,
  requireAuthMiddleware,
  validationErrorHook,
} from "@/server/middleware/auth";

const taskRoutes = new Hono<AuthEnv>();

taskRoutes.use("*", requireAuthMiddleware);

export async function resolveOwnedBoardId(
  userId: string,
  requestedBoardId?: string,
): Promise<string | null> {
  if (requestedBoardId) {
    const [found] = await db
      .select({ id: boards.id })
      .from(boards)
      .where(and(eq(boards.id, requestedBoardId), eq(boards.ownerId, userId)));
    return found ? found.id : null;
  }

  const [existing] = await db
    .select({ id: boards.id })
    .from(boards)
    .where(eq(boards.ownerId, userId))
    .orderBy(asc(boards.createdAt));

  if (existing) {
    return existing.id;
  }

  const [created] = await db
    .insert(boards)
    .values({
      ownerId: userId,
      title: "Papan Utama",
    })
    .returning({ id: boards.id });

  return created ? created.id : null;
}

taskRoutes.get(
  "/",
  zValidator("query", taskQuerySchema, validationErrorHook),
  async (c) => {
    const userId = c.get("userId");
    const query = c.req.valid("query");

    const filters: SQL[] = [eq(tasks.userId, userId)];

    if (query.boardId) {
      filters.push(eq(tasks.boardId, query.boardId));
    }
    if (query.status) {
      filters.push(eq(tasks.status, query.status));
    }
    if (query.priority) {
      filters.push(eq(tasks.priority, query.priority));
    }
    if (query.q) {
      filters.push(ilike(tasks.title, `%${query.q}%`));
    }

    const rows = await db
      .select()
      .from(tasks)
      .where(and(...filters))
      .orderBy(asc(tasks.position), asc(tasks.createdAt));

    return c.json(tasksListResponseSchema.parse(rows), 200);
  },
);

taskRoutes.post(
  "/",
  zValidator("json", createTaskSchema, validationErrorHook),
  async (c) => {
    const userId = c.get("userId");
    const input = c.req.valid("json");

    const boardId = await resolveOwnedBoardId(userId, input.boardId);
    if (!boardId) {
      return c.json(
        apiErrorResponseSchema.parse({
          error: "Papan tidak ditemukan.",
          code: "BOARD_NOT_FOUND",
        }),
        404,
      );
    }

    let position = input.position;
    if (position === undefined) {
      const [lastInColumn] = await db
        .select({ position: tasks.position })
        .from(tasks)
        .where(
          and(
            eq(tasks.boardId, boardId),
            eq(tasks.userId, userId),
            eq(tasks.status, input.status),
          ),
        )
        .orderBy(desc(tasks.position))
        .limit(1);
      position = lastInColumn ? lastInColumn.position + 1 : 0;
    }

    const [created] = await db
      .insert(tasks)
      .values({
        boardId,
        userId,
        title: input.title,
        description: input.description ?? null,
        status: input.status,
        priority: input.priority,
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        assignee: input.assignee ?? null,
        isInnovation: input.isInnovation,
        position,
      })
      .returning();

    return c.json(taskResponseSchema.parse(created), 201);
  },
);

async function handleTaskUpdate(
  userId: string,
  id: string,
  input: ReturnType<typeof updateTaskSchema.parse>,
) {
  const [updated] = await db
    .update(tasks)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: input.description || null }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.position !== undefined ? { position: input.position } : {}),
      ...(input.dueDate !== undefined
        ? { dueDate: input.dueDate ? new Date(input.dueDate) : null }
        : {}),
      ...(input.assignee !== undefined ? { assignee: input.assignee } : {}),
      ...(input.isInnovation !== undefined
        ? { isInnovation: input.isInnovation }
        : {}),
    })
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
    .returning();

  return updated ?? null;
}

taskRoutes.patch(
  "/:id",
  zValidator("param", taskParamsSchema, validationErrorHook),
  zValidator("json", updateTaskSchema, validationErrorHook),
  async (c) => {
    const userId = c.get("userId");
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");

    const updated = await handleTaskUpdate(userId, id, input);
    if (!updated) {
      return c.json(
        apiErrorResponseSchema.parse({
          error: "Task tidak ditemukan.",
          code: "NOT_FOUND",
        }),
        404,
      );
    }

    return c.json(taskResponseSchema.parse(updated), 200);
  },
);

taskRoutes.put(
  "/:id",
  zValidator("param", taskParamsSchema, validationErrorHook),
  zValidator("json", updateTaskSchema, validationErrorHook),
  async (c) => {
    const userId = c.get("userId");
    const { id } = c.req.valid("param");
    const input = c.req.valid("json");

    const updated = await handleTaskUpdate(userId, id, input);
    if (!updated) {
      return c.json(
        apiErrorResponseSchema.parse({
          error: "Task tidak ditemukan.",
          code: "NOT_FOUND",
        }),
        404,
      );
    }

    return c.json(taskResponseSchema.parse(updated), 200);
  },
);

taskRoutes.delete(
  "/:id",
  zValidator("param", taskParamsSchema, validationErrorHook),
  async (c) => {
    const userId = c.get("userId");
    const { id } = c.req.valid("param");

    const [removed] = await db
      .delete(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning();

    if (!removed) {
      return c.json(
        apiErrorResponseSchema.parse({
          error: "Task tidak ditemukan.",
          code: "NOT_FOUND",
        }),
        404,
      );
    }

    return c.json(
      deleteTaskResponseSchema.parse({
        message: "Task berhasil dihapus.",
        task: removed,
      }),
      200,
    );
  },
);

export default taskRoutes;
