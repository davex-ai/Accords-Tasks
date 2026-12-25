import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/server/db/client";
import * as schema from "@/server/db/schema";

type AuthEnv = Record<string, string | undefined>;

export function isGoogleEnabled(env: AuthEnv = process.env): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

export function createAuth(env: AuthEnv = process.env) {
  const secret = env.BETTER_AUTH_SECRET;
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
    baseURL: env.BETTER_AUTH_URL ?? "http://localhost:3000",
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
