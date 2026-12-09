import { zValidator } from "@hono/zod-validator";
import { and, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "@/db";
import { boards, tasks } from "@/db/schema";
import { POSITION_GAP } from "@/lib/positions";
import { checkAiRateLimit } from "@/lib/ratelimit";
import { apiErrorResponseSchema } from "@/schemas/common";
import {
  aiBreakdownRequestSchema,
  aiBreakdownSaveResponseSchema,
  aiBreakdownSaveSchema,
  aiBreakdownSchema,
} from "@/schemas/task";
import {
  type AuthEnv,
  requireAuthMiddleware,
  validationErrorHook,
} from "@/server/middleware/auth";
import { resolveOwnedBoardId } from "@/server/routes/tasks";
import {
  AiServiceError,
  generateTaskBreakdown,
} from "@/server/services/ai-breakdown";

const aiRoutes = new Hono<AuthEnv>();

aiRoutes.use("*", requireAuthMiddleware);

aiRoutes.post(
  "/breakdown",
  zValidator("json", aiBreakdownRequestSchema, validationErrorHook),
  async (c) => {
    const userId = c.get("userId");
    const rate = await checkAiRateLimit(userId);

    c.header("X-RateLimit-Limit", String(rate.limit));
    c.header("X-RateLimit-Remaining", String(rate.remaining));
    c.header("X-RateLimit-Reset", String(rate.reset));

    if (!rate.success) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((rate.reset - Date.now()) / 1000),
      );
      c.header("Retry-After", String(retryAfterSeconds));
      return c.json(
        apiErrorResponseSchema.parse({
          error: "Terlalu banyak permintaan AI. Tunggu sebentar lalu coba lagi.",
          code: "RATE_LIMITED",
        }),
        429,
      );
    }

    const { prompt, members } = c.req.valid("json");

    try {
      const result = await generateTaskBreakdown(prompt, members);
      return c.json(aiBreakdownSchema.parse(result), 200);
    } catch (err) {
      if (err instanceof AiServiceError) {
        return c.json(
          apiErrorResponseSchema.parse({
            error: err.message,
            code: err.code,
          }),
          err.status as 429 | 502 | 503,
        );
      }
      throw err;
    }
  },
);

aiRoutes.post(
  "/breakdown/save",
  zValidator("json", aiBreakdownSaveSchema, validationErrorHook),
  async (c) => {
    const userId = c.get("userId");
    const input = c.req.valid("json");

    let createdBoard: typeof boards.$inferSelect | undefined;
    let boardId: string | null = null;

    if (input.newBoardTitle) {
      const [insertedBoard] = await db
        .insert(boards)
        .values({ ownerId: userId, title: input.newBoardTitle })
        .returning();
      createdBoard = insertedBoard;
      boardId = insertedBoard?.id ?? null;
    } else {
      boardId = await resolveOwnedBoardId(userId, input.boardId);
    }

    if (!boardId) {
      return c.json(
        apiErrorResponseSchema.parse({
          error: "Papan tidak ditemukan.",
          code: "BOARD_NOT_FOUND",
        }),
        404,
      );
    }

    const [lastInColumn] = await db
      .select({ position: tasks.position })
      .from(tasks)
      .where(
        and(
          eq(tasks.boardId, boardId),
          eq(tasks.userId, userId),
          eq(tasks.status, input.targetStatus),
        ),
      )
      .orderBy(desc(tasks.position))
      .limit(1);

    const basePosition = lastInColumn ? lastInColumn.position : 0;

    const inserted = await db
      .insert(tasks)
      .values(
        input.tasks.map((item, idx) => ({
          boardId,
          userId,
          title: item.title,
          description: item.description || null,
          status: input.targetStatus,
          priority: item.priority,
          assignee: item.assignee ?? null,
          isInnovation: item.isInnovation,
          position: basePosition + (idx + 1) * POSITION_GAP,
        })),
      )
      .returning();

    return c.json(
      aiBreakdownSaveResponseSchema.parse({
        ...(createdBoard ? { board: createdBoard } : {}),
        tasks: inserted,
      }),
      201,
    );
  },
);

export default aiRoutes;
