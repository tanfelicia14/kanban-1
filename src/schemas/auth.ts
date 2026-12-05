import { z } from "zod";

export const AUTH_NAME_MIN = 2;
export const AUTH_NAME_MAX = 60;
export const AUTH_PASSWORD_MIN = 8;
export const AUTH_PASSWORD_MAX = 128;

export const passwordRuleSchema = z
  .string()
  .min(AUTH_PASSWORD_MIN, `Kata sandi minimal ${AUTH_PASSWORD_MIN} karakter.`)
  .max(AUTH_PASSWORD_MAX, `Kata sandi maksimal ${AUTH_PASSWORD_MAX} karakter.`)
  .regex(/[A-Za-z]/, "Kata sandi harus mengandung minimal satu huruf.")
  .regex(/[0-9]/, "Kata sandi harus mengandung minimal satu angka.");

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi.")
    .min(AUTH_PASSWORD_MIN, `Kata sandi minimal ${AUTH_PASSWORD_MIN} karakter.`),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(AUTH_NAME_MIN, `Nama minimal ${AUTH_NAME_MIN} karakter.`)
    .max(AUTH_NAME_MAX, `Nama maksimal ${AUTH_NAME_MAX} karakter.`),
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  password: passwordRuleSchema,
});

export const providersResponseSchema = z.object({
  google: z.boolean(),
  github: z.boolean(),
  facebook: z.boolean(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ProvidersResponse = z.infer<typeof providersResponseSchema>;
