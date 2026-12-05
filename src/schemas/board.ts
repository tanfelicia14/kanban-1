import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { boards } from "@/db/schema";

export const BOARD_TITLE_MIN = 1;
export const BOARD_TITLE_MAX = 80;

const requiredIsoStringSchema = z
  .union([z.date(), z.string()])
  .transform((value) => (value instanceof Date ? value.toISOString() : value));

export const boardResponseSchema = createSelectSchema(boards, {
  createdAt: requiredIsoStringSchema,
}).pick({
  id: true,
  ownerId: true,
  title: true,
  createdAt: true,
});

export const boardsListResponseSchema = z.array(boardResponseSchema);

export const createBoardSchema = createInsertSchema(boards, {
  title: z
    .string()
    .trim()
    .min(BOARD_TITLE_MIN, "Judul papan wajib diisi.")
    .max(BOARD_TITLE_MAX, `Judul papan maksimal ${BOARD_TITLE_MAX} karakter.`),
}).pick({
  title: true,
});

export const boardParamsSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "ID papan wajib diisi.")
    .max(128, "ID papan tidak valid."),
});

export type Board = z.infer<typeof boardResponseSchema>;
export type CreateBoardInput = z.infer<typeof createBoardSchema>;
