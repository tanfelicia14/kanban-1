import { zValidator } from "@hono/zod-validator";
import { and, asc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "@/db";
import { task } from "@/db/schema";
import { auth } from "@/lib/auth";
import { createTaskSchema, updateTaskSchema } from "@/lib/validations/task";

type TaskEnv = {
  Variables: {
    userId: string;
  };
};

const taskRoutes = new Hono<TaskEnv>();

taskRoutes.use("*", async (c, next) => {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });

  if (!session) {
    return c.json({ error: "Sesi tidak ditemukan. Silakan masuk terlebih dahulu." }, 401);
  }

  c.set("userId", session.user.id);
  await next();
});

taskRoutes.get("/", async (c) => {
  const userId = c.get("userId");
  const rows = await db
    .select()
    .from(task)
    .where(eq(task.ownerId, userId))
    .orderBy(asc(task.createdAt));

  return c.json(rows, 200);
});

taskRoutes.post(
  "/",
  zValidator("json", createTaskSchema, (result, c) => {
    if (!result.success) {
      const firstError = result.error.issues[0]?.message ?? "Data task tidak valid.";
      return c.json({ error: firstError }, 400);
    }
  }),
  async (c) => {
    const userId = c.get("userId");
    const input = c.req.valid("json");

    const [created] = await db
      .insert(task)
      .values({
        title: input.title,
        description: input.description ?? null,
        status: input.status,
        priority: input.priority,
        ownerId: userId,
      })
      .returning();

    return c.json(created, 201);
  },
);

taskRoutes.patch(
  "/:id",
  zValidator("json", updateTaskSchema, (result, c) => {
    if (!result.success) {
      const firstError = result.error.issues[0]?.message ?? "Data pembaruan tidak valid.";
      return c.json({ error: firstError }, 400);
    }
  }),
  async (c) => {
    const userId = c.get("userId");
    const id = c.req.param("id");
    const input = c.req.valid("json");

    const [updated] = await db
      .update(task)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined
          ? { description: input.description || null }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
      })
      .where(and(eq(task.id, id), eq(task.ownerId, userId)))
      .returning();

    if (!updated) {
      return c.json({ error: "Task tidak ditemukan." }, 404);
    }

    return c.json(updated, 200);
  },
);

taskRoutes.delete("/:id", async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");

  const [removed] = await db
    .delete(task)
    .where(and(eq(task.id, id), eq(task.ownerId, userId)))
    .returning();

  if (!removed) {
    return c.json({ error: "Task tidak ditemukan." }, 404);
  }

  return c.json(
    { message: "Task berhasil dihapus.", task: removed },
    200,
  );
});

export default taskRoutes;
