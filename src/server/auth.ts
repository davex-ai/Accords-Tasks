import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/server/db/client";
import * as schema from "@/server/db/schema";

type AuthEnv = Record<string, string | undefined>;

export function isGoogleEnabled(env: AuthEnv = process.env): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function toOrigin(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    return new URL(trimmed).origin;
  } catch {
    try {
      return new URL(`https://${trimmed}`).origin;
    } catch {
      return null;
    }
  }
}

/**
 * Picks the public origin for auth links and the list of origins that may
 * call the auth API. An origin that is not in this list fails with
 * "Invalid origin" (the CSRF check from Better Auth).
 */
export function resolveAuthOrigins(env: AuthEnv = process.env): {
  baseURL: string;
  trustedOrigins: string[];
} {
  const configured = toOrigin(env.BETTER_AUTH_URL);
  const vercelUrl =
    toOrigin(env.VERCEL_PROJECT_PRODUCTION_URL) ?? toOrigin(env.VERCEL_URL);
  const baseURL = configured ?? vercelUrl ?? "http://localhost:3000";
  const extra = (env.BETTER_AUTH_TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((value) => toOrigin(value))
    .filter((value): value is string => Boolean(value));
  const trustedOrigins = Array.from(
    new Set(
      [baseURL, vercelUrl, ...extra].filter(
        (value): value is string => Boolean(value),
      ),
    ),
  );
  return { baseURL, trustedOrigins };
}

export function createAuth(env: AuthEnv = process.env) {
  const secret = env.BETTER_AUTH_SECRET;
  const { baseURL, trustedOrigins } = resolveAuthOrigins(env);
  const googleClientId = env.GOOGLE_CLIENT_ID;
  const googleClientSecret = env.GOOGLE_CLIENT_SECRET;
  const google =
    googleClientId && googleClientSecret
      ? {
          socialProviders: {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
              prompt: "select_account" as const,
            },
          },
        }
      : {};

  return betterAuth({
    baseURL,
    trustedOrigins,
    ...(secret ? { secret } : {}),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    ...google,
    account: {
      // Existing emails are not verified. Never link a Google account to an
      // existing user by matching email. Signed-in users can use linkSocial.
      accountLinking: {
        disableImplicitLinking: true,
      },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      storage: "database",
      modelName: "rateLimit",
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 10 },
        "/sign-in/social": { window: 60, max: 20 },
      },
    },
    plugins: [nextCookies()],
  });
}

export const auth = createAuth();
