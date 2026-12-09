import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { clientEnv, serverEnv } from "@/env";
import { hasUpstashConfig, redisSecondaryStorage } from "@/lib/ratelimit";

const appUrl = serverEnv.BETTER_AUTH_URL || clientEnv.NEXT_PUBLIC_APP_URL;
const isProduction = serverEnv.NODE_ENV === "production";

export const configuredSocialProviders = {
  google: Boolean(serverEnv.GOOGLE_CLIENT_ID && serverEnv.GOOGLE_CLIENT_SECRET),
  github: Boolean(serverEnv.GITHUB_CLIENT_ID && serverEnv.GITHUB_CLIENT_SECRET),
  facebook: Boolean(
    serverEnv.FACEBOOK_CLIENT_ID && serverEnv.FACEBOOK_CLIENT_SECRET,
  ),
};

export const auth = betterAuth({
  appName: "Deftly",
  baseURL: appUrl,
  secret: serverEnv.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google", "github"],
      disableImplicitLinking: false,
      requireLocalEmailVerified: false,
      allowDifferentEmails: false,
    },
  },
  socialProviders: {
    ...(configuredSocialProviders.google
      ? {
          google: {
            clientId: serverEnv.GOOGLE_CLIENT_ID,
            clientSecret: serverEnv.GOOGLE_CLIENT_SECRET,
            scope: ["email", "profile"],
          },
        }
      : {}),
    ...(configuredSocialProviders.github
      ? {
          github: {
            clientId: serverEnv.GITHUB_CLIENT_ID,
            clientSecret: serverEnv.GITHUB_CLIENT_SECRET,
            scope: ["read:user", "user:email"],
          },
        }
      : {}),
    ...(configuredSocialProviders.facebook
      ? {
          facebook: {
            clientId: serverEnv.FACEBOOK_CLIENT_ID,
            clientSecret: serverEnv.FACEBOOK_CLIENT_SECRET,
            scope: ["email", "public_profile"],
          },
        }
      : {}),
  },
  secondaryStorage: redisSecondaryStorage,
  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
    storage: hasUpstashConfig ? "secondary-storage" : "memory",
    customRules: {
      "/sign-in/email": {
        window: 60,
        max: 5,
      },
      "/sign-up/email": {
        window: 60,
        max: 5,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  advanced: {
    useSecureCookies: isProduction,
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
      path: "/",
    },
  },
  trustedOrigins: [
    appUrl,
    clientEnv.NEXT_PUBLIC_APP_URL,
    "http://localhost:3000",
  ],
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
