import { zValidator } from "@hono/zod-validator";
import { asc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "@/db";
import { boards } from "@/db/schema";
import {
  boardResponseSchema,
  boardsListResponseSchema,
  createBoardSchema,
} from "@/schemas/board";
import {
  type AuthEnv,
  requireAuthMiddleware,
  validationErrorHook,
} from "@/server/middleware/auth";

const boardRoutes = new Hono<AuthEnv>();

boardRoutes.use("*", requireAuthMiddleware);

boardRoutes.get("/", async (c) => {
  const userId = c.get("userId");

  let rows = await db
    .select()
    .from(boards)
    .where(eq(boards.ownerId, userId))
    .orderBy(asc(boards.createdAt));

  if (rows.length === 0) {
    const [defaultBoard] = await db
      .insert(boards)
      .values({
        ownerId: userId,
        title: "Papan Utama",
      })
      .returning();
    if (defaultBoard) {
      rows = [defaultBoard];
    }
  }

  return c.json(boardsListResponseSchema.parse(rows), 200);
});

boardRoutes.post(
  "/",
  zValidator("json", createBoardSchema, validationErrorHook),
  async (c) => {
    const userId = c.get("userId");
    const input = c.req.valid("json");

    const [created] = await db
      .insert(boards)
      .values({
        ownerId: userId,
        title: input.title,
      })
      .returning();

    return c.json(boardResponseSchema.parse(created), 201);
  },
);

export default boardRoutes;
