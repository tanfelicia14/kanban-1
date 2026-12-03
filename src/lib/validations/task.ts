import { z } from "zod";

export const taskStatusSchema = z.enum(["todo", "in-progress", "done"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high"]);

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Judul task wajib diisi.")
    .max(120, "Judul task maksimal 120 karakter."),
  description: z
    .string()
    .trim()
    .max(1000, "Deskripsi maksimal 1000 karakter.")
    .optional(),
  status: taskStatusSchema.optional().default("todo"),
  priority: taskPrioritySchema.optional().default("medium"),
});

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Judul task tidak boleh kosong.")
      .max(120, "Judul task maksimal 120 karakter.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(1000, "Deskripsi maksimal 1000 karakter.")
      .nullable()
      .optional(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu field harus dikirim untuk memperbarui task.",
  });
