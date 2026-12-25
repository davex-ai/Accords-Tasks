import { describe, expect, it } from "vitest";
import { validateDatabaseUrl } from "@/server/db/client";

describe("validateDatabaseUrl", () => {
  it("accepts a normal connection URL", () => {
    const url = "postgresql://postgres:secret@localhost:5432/calmdo_dev";
    expect(validateDatabaseUrl(url)).toBe(url);
  });

  it("accepts a percent-encoded password with special characters", () => {
    const url =
      "postgresql://postgres.abc:pw%40part%2F%26x@aws-0-eu-central-1.pooler.supabase.com:5432/postgres?sslmode=require";
    expect(validateDatabaseUrl(url)).toBe(url);
  });

  it("rejects a password with an unencoded @", () => {
    const broken =
      "postgresql://postgres.abc:pw@part/&x@aws-0-eu-central-1.pooler.supabase.com:5432/postgres";
    expect(() => validateDatabaseUrl(broken)).toThrow(/Percent-encode/);
  });

  it("rejects a value that is not a URL", () => {
    expect(() => validateDatabaseUrl("not a url")).toThrow(/malformed/);
  });
});
