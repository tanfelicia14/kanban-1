import { z } from "zod";

const postgresUrlSchema = z
  .string()
  .trim()
  .min(1, "URL PostgreSQL wajib diisi.")
  .refine(
    (val) => val.startsWith("postgres://") || val.startsWith("postgresql://"),
    "URL harus diawali postgres:// atau postgresql://",
  );

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || /^https?:\/\/.+/.test(val),
    "Harus berupa URL http:// atau https:// yang valid.",
  )
  .optional()
  .default("");

export const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z
    .string()
    .trim()
    .url("NEXT_PUBLIC_APP_URL harus berupa URL yang valid.")
    .default("http://localhost:3000"),
});

export const serverEnvSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    DATABASE_URL: postgresUrlSchema,
    DIRECT_URL: postgresUrlSchema,
    BETTER_AUTH_SECRET: z
      .string()
      .trim()
      .min(32, "BETTER_AUTH_SECRET wajib minimal 32 karakter."),
    BETTER_AUTH_URL: z
      .string()
      .trim()
      .url("BETTER_AUTH_URL harus berupa URL yang valid."),
    UPSTASH_REDIS_REST_URL: optionalUrlSchema,
    UPSTASH_REDIS_REST_TOKEN: z.string().trim().optional().default(""),
    GOOGLE_CLIENT_ID: z.string().trim().optional().default(""),
    GOOGLE_CLIENT_SECRET: z.string().trim().optional().default(""),
    GITHUB_CLIENT_ID: z.string().trim().optional().default(""),
    GITHUB_CLIENT_SECRET: z.string().trim().optional().default(""),
    FACEBOOK_CLIENT_ID: z.string().trim().optional().default(""),
    FACEBOOK_CLIENT_SECRET: z.string().trim().optional().default(""),
    AI_PROVIDER: z.string().trim().optional().default(""),
    AI_API_KEY: z.string().trim().optional().default(""),
    AI_MODEL: z.string().trim().optional().default(""),
    AI_BASE_URL: optionalUrlSchema,
    SEKAI_API_KEY: z.string().trim().optional().default(""),
  })
  .superRefine((data, ctx) => {
    const pairs: Array<[keyof typeof data, keyof typeof data, string]> = [
      ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "Google"],
      ["GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET", "GitHub"],
      ["FACEBOOK_CLIENT_ID", "FACEBOOK_CLIENT_SECRET", "Facebook"],
    ];

    for (const [idKey, secretKey, label] of pairs) {
      const hasId = Boolean(data[idKey]);
      const hasSecret = Boolean(data[secretKey]);

      if (hasId && !hasSecret) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [secretKey],
          message: `${secretKey} wajib diisi jika ${idKey} sudah diisi (OAuth ${label}).`,
        });
      } else if (!hasId && hasSecret) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [idKey],
          message: `${idKey} wajib diisi jika ${secretKey} sudah diisi (OAuth ${label}).`,
        });
      }
    }
  });

export type ClientEnv = z.infer<typeof clientEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

function formatEnvErrors(issues: z.ZodIssue[]): string {
  return issues
    .map((issue) => `  - ${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("\n");
}

function parseClientEnv(): ClientEnv {
  const raw = {
    NEXT_PUBLIC_APP_URL:
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  };
  const parsed = clientEnvSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      `Konfigurasi environment publik tidak valid:\n${formatEnvErrors(parsed.error.issues)}`,
    );
  }
  return parsed.data;
}

const isBuildPhase =
  process.env.NEXT_PHASE === "phase-production-build" &&
  process.env.STRICT_ENV_VALIDATION !== "1";

const isBrowser = typeof window !== "undefined";

function parseServerEnv(): ServerEnv {
  if (isBrowser) {
    throw new Error("serverEnv tidak boleh diakses dari kode client/browser.");
  }

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    if (isBuildPhase) {
      return {
        NODE_ENV:
          process.env.NODE_ENV === "production"
            ? "production"
            : process.env.NODE_ENV === "test"
              ? "test"
              : "development",
        DATABASE_URL: process.env.DATABASE_URL ?? "",
        DIRECT_URL: process.env.DIRECT_URL ?? "",
        BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? "",
        BETTER_AUTH_URL:
          process.env.BETTER_AUTH_URL || "http://localhost:3000",
        UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL ?? "",
        UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN ?? "",
        GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ?? "",
        GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ?? "",
        GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID ?? "",
        GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET ?? "",
        FACEBOOK_CLIENT_ID: process.env.FACEBOOK_CLIENT_ID ?? "",
        FACEBOOK_CLIENT_SECRET: process.env.FACEBOOK_CLIENT_SECRET ?? "",
        AI_PROVIDER: process.env.AI_PROVIDER ?? "",
        AI_API_KEY: process.env.AI_API_KEY ?? "",
        AI_MODEL: process.env.AI_MODEL ?? "",
        AI_BASE_URL: process.env.AI_BASE_URL ?? "",
        SEKAI_API_KEY: process.env.SEKAI_API_KEY ?? "",
      };
    }

    throw new Error(
      `Konfigurasi environment server (.env.local) tidak lengkap atau tidak valid:\n${formatEnvErrors(parsed.error.issues)}\nSalin .env.example menjadi .env.local lalu lengkapi nilainya.`,
    );
  }

  return parsed.data;
}

export const clientEnv: ClientEnv = parseClientEnv();

let cachedServerEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (!cachedServerEnv) {
    cachedServerEnv = parseServerEnv();
  }
  return cachedServerEnv;
}

export function assertServerEnv(): ServerEnv {
  cachedServerEnv = null;
  return getServerEnv();
}

export const serverEnv: ServerEnv = isBrowser
  ? (new Proxy(
      {},
      {
        get() {
          throw new Error(
            "serverEnv hanya boleh diakses di sisi server, bukan di browser.",
          );
        },
      },
    ) as ServerEnv)
  : getServerEnv();
