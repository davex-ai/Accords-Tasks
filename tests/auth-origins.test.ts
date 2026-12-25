import { describe, expect, it } from "vitest";
import { resolveAuthOrigins } from "@/server/auth";

describe("auth origins", () => {
  it("uses BETTER_AUTH_URL when it is set", () => {
    const result = resolveAuthOrigins({
      BETTER_AUTH_URL: "https://accords-tasks.vercel.app/",
    });
    expect(result.baseURL).toBe("https://accords-tasks.vercel.app");
    expect(result.trustedOrigins).toContain("https://accords-tasks.vercel.app");
  });

  it("falls back to the Vercel production URL when BETTER_AUTH_URL is empty", () => {
    const result = resolveAuthOrigins({
      VERCEL_PROJECT_PRODUCTION_URL: "accords-tasks.vercel.app",
    });
    expect(result.baseURL).toBe("https://accords-tasks.vercel.app");
    expect(result.trustedOrigins).toContain("https://accords-tasks.vercel.app");
  });

  it("falls back to the Vercel deployment URL and trusts both Vercel hosts", () => {
    const result = resolveAuthOrigins({
      BETTER_AUTH_URL: "https://accords-tasks.vercel.app",
      VERCEL_URL: "accords-tasks-abc123.vercel.app",
    });
    expect(result.baseURL).toBe("https://accords-tasks.vercel.app");
    expect(result.trustedOrigins).toContain("https://accords-tasks.vercel.app");
    expect(result.trustedOrigins).toContain("https://accords-tasks-abc123.vercel.app");
  });

  it("trusts extra origins from BETTER_AUTH_TRUSTED_ORIGINS", () => {
    const result = resolveAuthOrigins({
      BETTER_AUTH_URL: "https://accords-tasks.vercel.app",
      BETTER_AUTH_TRUSTED_ORIGINS:
        "http://localhost:3000, https://preview.example.com ,not a url",
    });
    expect(result.trustedOrigins).toEqual(
      expect.arrayContaining([
        "https://accords-tasks.vercel.app",
        "http://localhost:3000",
        "https://preview.example.com",
      ]),
    );
  });

  it("uses localhost when no URL is configured", () => {
    const result = resolveAuthOrigins({});
    expect(result.baseURL).toBe("http://localhost:3000");
    expect(result.trustedOrigins).toEqual(["http://localhost:3000"]);
  });
});
