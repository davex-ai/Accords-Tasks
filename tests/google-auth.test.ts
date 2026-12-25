import { describe, expect, it } from "vitest";
import { handleOAuthUserInfo } from "better-auth/oauth2";
import { and, eq } from "drizzle-orm";
import { createAuth } from "@/server/auth";
import { db } from "@/server/db/client";
import { account, user } from "@/server/db/schema";
import { getOAuthErrorMessage } from "@/lib/auth-validation";

const testEnv = {
  BETTER_AUTH_SECRET: "test-secret-0123456789abcdef0123456789abcdef",
  BETTER_AUTH_URL: "http://localhost:3000",
  GOOGLE_CLIENT_ID: "test-google-client-id",
  GOOGLE_CLIENT_SECRET: "test-google-client-secret",
};

function oauthCall(context: unknown, email: string, sub: string) {
  return handleOAuthUserInfo({ context } as never, {
    userInfo: {
      id: sub,
      email,
      name: "Google User",
      emailVerified: true,
      image: null,
    },
    account: {
      providerId: "google",
      accountId: sub,
      accessToken: "test-access-token",
    },
    callbackURL: "/lists",
    source: { method: "oauth", oauth: { providerId: "google" } },
  });
}

describe("Google sign-in", () => {
  it("enables the Google provider only when credentials are set", async () => {
    const withGoogle = createAuth(testEnv);
    const withCtx = await withGoogle.$context;
    expect(withCtx.socialProviders.map((provider) => provider.id)).toContain("google");
    expect(withCtx.options.account?.accountLinking?.disableImplicitLinking).toBe(true);

    const withoutGoogle = createAuth({
      ...testEnv,
      GOOGLE_CLIENT_ID: undefined,
      GOOGLE_CLIENT_SECRET: undefined,
    });
    const withoutCtx = await withoutGoogle.$context;
    expect(withoutCtx.socialProviders.map((provider) => provider.id)).not.toContain(
      "google",
    );
  });

  it("creates a new user with Google and signs the same user in again", async () => {
    const auth = createAuth(testEnv);
    const ctx = await auth.$context;

    const first = await oauthCall(ctx, "new-google@example.com", "google-sub-new");
    expect(first.error).toBeFalsy();
    if (!first.data) throw new Error("new Google user was not created");
    const createdId = first.data.user.id;

    const second = await oauthCall(ctx, "new-google@example.com", "google-sub-new");
    expect(second.error).toBeFalsy();
    if (!second.data) throw new Error("returning Google user was not signed in");
    expect(second.data.user.id).toBe(createdId);

    const users = await db
      .select()
      .from(user)
      .where(eq(user.email, "new-google@example.com"));
    expect(users).toHaveLength(1);
    const accounts = await db
      .select()
      .from(account)
      .where(and(eq(account.userId, createdId), eq(account.providerId, "google")));
    expect(accounts).toHaveLength(1);
  });

  it("does not link Google to an existing password email automatically", async () => {
    const auth = createAuth(testEnv);
    const ctx = await auth.$context;

    const existingId = "existing-email-user";
    await db.insert(user).values({
      id: existingId,
      name: "Existing",
      email: "existing@example.com",
      emailVerified: false,
    });

    const result = await oauthCall(ctx, "existing@example.com", "google-sub-existing");
    expect(result.error).toBe("account not linked");
    expect(result.data).toBeNull();

    const googleAccounts = await db
      .select()
      .from(account)
      .where(and(eq(account.userId, existingId), eq(account.providerId, "google")));
    expect(googleAccounts).toHaveLength(0);

    const [row] = await db.select().from(user).where(eq(user.id, existingId));
    expect(row.emailVerified).toBe(false);
  });

  it("redirects a cancelled Google sign-in back with a clear error code", async () => {
    const auth = createAuth(testEnv);
    const start = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-in/social", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          provider: "google",
          callbackURL: "/lists",
          errorCallbackURL: "/login",
          disableRedirect: true,
        }),
      }),
    );
    expect(start.status).toBe(200);
    const startBody = (await start.json()) as { url: string };
    const state = new URL(startBody.url).searchParams.get("state");
    expect(state).toBeTruthy();
    const cookies = start.headers.getSetCookie().map((cookie) => cookie.split(";")[0]);

    const callback = await auth.handler(
      new Request(
        `http://localhost:3000/api/auth/callback/google?error=access_denied&state=${encodeURIComponent(state ?? "")}`,
        { headers: { Cookie: cookies.join("; ") } },
      ),
    );
    expect(callback.status).toBe(302);
    const location = callback.headers.get("location") ?? "";
    const redirect = new URL(location, "http://localhost:3000");
    expect(redirect.pathname).toBe("/login");
    expect(redirect.searchParams.get("error")).toBe("access_denied");
  });

  it("accepts a sign-in start from the trusted production origin", async () => {
    const auth = createAuth({
      ...testEnv,
      VERCEL_PROJECT_PRODUCTION_URL: "accords-tasks.vercel.app",
    });
    const start = await auth.handler(
      new Request("https://accords-tasks.vercel.app/api/auth/sign-in/social", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://accords-tasks.vercel.app",
        },
        body: JSON.stringify({
          provider: "google",
          callbackURL: "/lists",
          errorCallbackURL: "/login",
          disableRedirect: true,
        }),
      }),
    );
    expect(start.status).toBe(200);
  });

  it("shows clear messages for Google errors", () => {
    expect(getOAuthErrorMessage("account_not_linked", "signin")).toMatch(
      /already has a CalmDo password account/i,
    );
    expect(getOAuthErrorMessage("access_denied", "signin")).toMatch(/cancelled/i);
    expect(getOAuthErrorMessage("email_does_not_match", "link")).toMatch(/different email/i);
    expect(getOAuthErrorMessage("access_denied", "link")).toMatch(/cancelled/i);
    expect(getOAuthErrorMessage(null, "signin")).toBeNull();
  });
});
