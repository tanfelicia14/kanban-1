import {
  createInsertSchema,
  createSelectSchema,
  createUpdateSchema,
} from "drizzle-zod";
import { z } from "zod";
import { boardResponseSchema } from "@/schemas/board";
import { tasks } from "@/db/schema";

export const TASK_TITLE_MIN = 1;
export const TASK_TITLE_MAX = 120;
export const TASK_DESCRIPTION_MAX = 1000;
export const TASK_ASSIGNEE_MAX = 60;
export const AI_PROMPT_MIN = 3;
export const AI_PROMPT_MAX = 300;
export const AI_BREAKDOWN_MIN_ITEMS = 1;
export const AI_BREAKDOWN_MAX_ITEMS = 10;

export const taskStatusValues = [
  "backlog",
  "todo",
  "in-progress",
  "done",
] as const;
export const taskPriorityValues = ["low", "medium", "high"] as const;

export const taskStatusSchema = z.enum(taskStatusValues);
export const taskPrioritySchema = z.enum(taskPriorityValues);

const isoDateStringSchema = z
  .union([z.date(), z.string(), z.null()])
  .transform((value) => {
    if (value === null || value === "") return null;
    if (value instanceof Date) return value.toISOString();
    return value;
  });

const requiredIsoStringSchema = z
  .union([z.date(), z.string()])
  .transform((value) => (value instanceof Date ? value.toISOString() : value));

const dueDateInputSchema = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === "") return null;
    if (val instanceof Date) return val.toISOString();
    return val;
  })
  .refine(
    (val) => {
      if (val === undefined || val === null) return true;
      return !Number.isNaN(Date.parse(val));
    },
    { message: "Tanggal tenggat tidak valid." },
  );

const assigneeInputSchema = z
  .union([z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    const trimmed = val.trim();
    return trimmed === "" ? null : trimmed;
  })
  .refine(
    (val) =>
      val === undefined || val === null || val.length <= TASK_ASSIGNEE_MAX,
    { message: `Penanggung jawab maksimal ${TASK_ASSIGNEE_MAX} karakter.` },
  );

const baseTaskSelectSchema = createSelectSchema(tasks, {
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  dueDate: isoDateStringSchema,
  createdAt: requiredIsoStringSchema,
  updatedAt: requiredIsoStringSchema,
});

export const taskResponseSchema = baseTaskSelectSchema.pick({
  id: true,
  boardId: true,
  userId: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  dueDate: true,
  assignee: true,
  isInnovation: true,
  position: true,
  createdAt: true,
  updatedAt: true,
});

export const tasksListResponseSchema = z.array(taskResponseSchema);

export const deleteTaskResponseSchema = z.object({
  message: z.string(),
  task: taskResponseSchema,
});

const baseTaskInsertSchema = createInsertSchema(tasks, {
  title: z
    .string()
    .trim()
    .min(TASK_TITLE_MIN, "Judul task wajib diisi.")
    .max(TASK_TITLE_MAX, `Judul task maksimal ${TASK_TITLE_MAX} karakter.`),
  description: z
    .string()
    .trim()
    .max(
      TASK_DESCRIPTION_MAX,
      `Deskripsi maksimal ${TASK_DESCRIPTION_MAX} karakter.`,
    )
    .nullable()
    .optional(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  boardId: z.string().trim().min(1, "Board ID tidak valid.").optional(),
  position: z.number().int().min(0).optional(),
});

export const createTaskSchema = baseTaskInsertSchema
  .pick({
    title: true,
    description: true,
    status: true,
    priority: true,
    boardId: true,
    position: true,
  })
  .extend({
    status: taskStatusSchema.default("todo"),
    priority: taskPrioritySchema.default("medium"),
    dueDate: dueDateInputSchema,
    assignee: assigneeInputSchema,
    isInnovation: z.boolean().optional().default(false),
    boardId: z.string().uuid().optional(),
  });

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(TASK_TITLE_MIN, "Judul task wajib diisi.")
    .max(TASK_TITLE_MAX, `Judul task maksimal ${TASK_TITLE_MAX} karakter.`),
  description: z
    .string()
    .trim()
    .max(
      TASK_DESCRIPTION_MAX,
      `Deskripsi maksimal ${TASK_DESCRIPTION_MAX} karakter.`,
    ),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  dueDate: z
    .string()
    .refine(
      (val) => val === "" || !Number.isNaN(Date.parse(val)),
      "Tanggal tenggat tidak valid.",
    ),
  assignee: z
    .string()
    .trim()
    .max(
      TASK_ASSIGNEE_MAX,
      `Penanggung jawab maksimal ${TASK_ASSIGNEE_MAX} karakter.`,
    ),
  isInnovation: z.boolean(),
});

const baseTaskUpdateSchema = createUpdateSchema(tasks, {
  title: z
    .string()
    .trim()
    .min(TASK_TITLE_MIN, "Judul task tidak boleh kosong.")
    .max(TASK_TITLE_MAX, `Judul task maksimal ${TASK_TITLE_MAX} karakter.`),
  description: z
    .string()
    .trim()
    .max(
      TASK_DESCRIPTION_MAX,
      `Deskripsi maksimal ${TASK_DESCRIPTION_MAX} karakter.`,
    )
    .nullable(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  position: z.number().int().min(0),
});

export const updateTaskSchema = baseTaskUpdateSchema
  .pick({
    title: true,
    description: true,
    status: true,
    priority: true,
    position: true,
  })
  .partial()
  .extend({
    dueDate: dueDateInputSchema,
    assignee: assigneeInputSchema,
    isInnovation: z.boolean().optional(),
  })
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: "Minimal satu field harus dikirim untuk memperbarui task.",
  });

export const taskParamsSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "ID task wajib diisi.")
    .max(128, "ID task tidak valid."),
});

export const taskQuerySchema = z.object({
  boardId: z.string().trim().min(1).optional(),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  q: z.string().trim().max(TASK_TITLE_MAX).optional(),
});

export const aiBreakdownItemSchema = z.object({
  title: z
    .string()
    .trim()
    .min(TASK_TITLE_MIN, "Judul sub-task wajib diisi.")
    .max(TASK_TITLE_MAX, `Judul sub-task maksimal ${TASK_TITLE_MAX} karakter.`),
  description: z
    .string()
    .trim()
    .max(
      TASK_DESCRIPTION_MAX,
      `Deskripsi sub-task maksimal ${TASK_DESCRIPTION_MAX} karakter.`,
    )
    .optional()
    .default(""),
  priority: taskPrioritySchema.default("medium"),
  assignee: assigneeInputSchema.default(null),
  isInnovation: z.boolean().optional().default(false),
});

export const aiBreakdownRequestSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(AI_PROMPT_MIN, "Tuliskan tugas minimal 3 karakter.")
    .max(
      AI_PROMPT_MAX,
      `Deskripsi tugas maksimal ${AI_PROMPT_MAX} karakter.`,
    ),
  members: z.string().trim().max(200).optional().default(""),
});

export const aiBreakdownSchema = z.object({
  tasks: z
    .array(aiBreakdownItemSchema)
    .min(AI_BREAKDOWN_MIN_ITEMS, "Minimal 1 task hasil breakdown.")
    .max(
      AI_BREAKDOWN_MAX_ITEMS,
      `Maksimal ${AI_BREAKDOWN_MAX_ITEMS} task per breakdown.`,
    ),
});

export const aiBreakdownSaveSchema = aiBreakdownSchema.extend({
  boardId: z.string().uuid("Board ID tidak valid.").optional(),
  targetStatus: z.enum(["backlog", "todo"]).optional().default("todo"),
  newBoardTitle: z
    .string()
    .trim()
    .min(1, "Nama papan baru wajib diisi.")
    .max(80, "Nama papan maksimal 80 karakter.")
    .optional(),
});

export const aiBreakdownSaveResponseSchema = z.object({
  board: boardResponseSchema.optional(),
  tasks: tasksListResponseSchema,
});

export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type Task = z.infer<typeof taskResponseSchema>;
export type CreateTaskInput = z.input<typeof createTaskSchema>;
export type UpdateTaskInput = z.input<typeof updateTaskSchema>;
export type TaskFormValues = z.infer<typeof taskFormSchema>;
export type TaskQueryInput = z.infer<typeof taskQuerySchema>;
export type AiBreakdownItem = z.infer<typeof aiBreakdownItemSchema>;
export type AiBreakdownOutput = z.infer<typeof aiBreakdownSchema>;
