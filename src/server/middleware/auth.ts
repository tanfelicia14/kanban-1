import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { auth } from "@/lib/auth";
import {
  apiErrorResponseSchema,
  formatZodFieldErrors,
  type IssueLike,
} from "@/schemas/common";

export type AuthEnv = {
  Variables: {
    userId: string;
  };
};

export const requireAuthMiddleware = createMiddleware<AuthEnv>(
  async (c, next) => {
    const session = await auth.api.getSession({
      headers: c.req.raw.headers,
    });

    if (!session) {
      return c.json(
        apiErrorResponseSchema.parse({
          error: "Sesi tidak ditemukan. Silakan masuk terlebih dahulu.",
          code: "UNAUTHORIZED",
        }),
        401,
      );
    }

    c.set("userId", session.user.id);
    await next();
  },
);

export function validationErrorHook<T>(
  result:
    | { success: true; data: T }
    | { success: false; error: { readonly issues: readonly IssueLike[] } },
  c: Context,
) {
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const fieldErrors = formatZodFieldErrors(result.error.issues);
    return c.json(
      apiErrorResponseSchema.parse({
        error: firstIssue?.message ?? "Data yang dikirim tidak valid.",
        code: "VALIDATION_ERROR",
        fieldErrors,
      }),
      400,
    );
  }
}
