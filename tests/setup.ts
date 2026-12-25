import { afterAll, beforeEach, vi } from "vitest";
import { sql } from "drizzle-orm";
import { closeDb, getDb } from "@/server/db/client";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

beforeEach(async () => {
  await getDb().execute(
    sql`TRUNCATE TABLE completions, recordings, steps, user_settings, items, lists, "session", "account", "verification", "user", rate_limit RESTART IDENTITY CASCADE`,
  );
});

afterAll(async () => {
  await closeDb();
});
