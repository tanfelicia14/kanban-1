import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { handle } from "hono/vercel";
import { clientEnv, serverEnv } from "@/env";
import { auth, configuredSocialProviders } from "@/lib/auth";
import { checkAuthRateLimit } from "@/lib/ratelimit";
import { providersResponseSchema } from "@/schemas/auth";
import { apiErrorResponseSchema } from "@/schemas/common";
import aiRoutes from "@/server/routes/ai";
import boardRoutes from "@/server/routes/boards";
import taskRoutes from "@/server/routes/tasks";

const allowedOrigins = Array.from(
  new Set(
    [
      "http://localhost:3000",
      serverEnv.BETTER_AUTH_URL,
      clientEnv.NEXT_PUBLIC_APP_URL,
    ].filter((origin): origin is string => Boolean(origin)),
  ),
);

const app = new Hono().basePath("/api");

app.use("*", secureHeaders());

app.use(
  "*",
  cors({
    origin: (origin) => {
      if (!origin) return allowedOrigins[0] ?? "http://localhost:3000";
      return allowedOrigins.includes(origin) ? origin : "";
    },
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    exposeHeaders: [
      "Content-Length",
      "X-RateLimit-Limit",
      "X-RateLimit-Remaining",
      "X-RateLimit-Reset",
    ],
    maxAge: 600,
    credentials: true,
  }),
);

function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return headers.get("x-real-ip") ?? "unknown";
}

app.use("/auth/*", async (c, next) => {
  const pathname = new URL(c.req.url).pathname;
  const isAuthAttempt =
    c.req.method === "POST" &&
    (pathname.startsWith("/api/auth/sign-in") ||
      pathname.startsWith("/api/auth/sign-up"));

  if (isAuthAttempt) {
    const ip = getClientIp(c.req.raw.headers);
    const result = await checkAuthRateLimit(`${pathname}:${ip}`);

    c.header("X-RateLimit-Limit", String(result.limit));
    c.header("X-RateLimit-Remaining", String(result.remaining));
    c.header("X-RateLimit-Reset", String(result.reset));

    if (!result.success) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((result.reset - Date.now()) / 1000),
      );
      c.header("Retry-After", String(retryAfterSeconds));
      return c.json(
        apiErrorResponseSchema.parse({
          error:
            "Terlalu banyak percobaan. Tunggu sebentar sebelum mencoba lagi.",
          code: "RATE_LIMITED",
        }),
        429,
      );
    }
  }

  await next();
});

app.get("/providers", (c) => {
  return c.json(providersResponseSchema.parse(configuredSocialProviders), 200);
});

app.all("/auth/*", (c) => auth.handler(c.req.raw));

app.route("/ai", aiRoutes);
app.route("/boards", boardRoutes);
app.route("/tasks", taskRoutes);

app.onError((err, c) => {
  console.error("[API Error]", err);
  return c.json(
    apiErrorResponseSchema.parse({
      error: "Terjadi gangguan pada server.",
      code: "INTERNAL_SERVER_ERROR",
    }),
    500,
  );
});

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);
export const OPTIONS = handle(app);
