import { z } from "zod";

export const apiErrorResponseSchema = z.object({
  error: z.string(),
  code: z.string().optional(),
  fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
});

export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;

export interface IssueLike {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

export function formatZodFieldErrors(
  issues: readonly IssueLike[],
): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of issues) {
    const key =
      issue.path.length > 0 ? issue.path.map(String).join(".") : "_form";
    const existing = fieldErrors[key] ?? [];
    existing.push(issue.message);
    fieldErrors[key] = existing;
  }

  return fieldErrors;
}
