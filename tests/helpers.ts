import { db } from "@/server/db/client";
import { user } from "@/server/db/schema";

export async function createTestUser(prefix: string) {
  const id = `${prefix}-${crypto.randomUUID()}`;
  const email = `${id}@example.com`;
  await db.insert(user).values({
    id,
    name: prefix,
    email,
    emailVerified: false,
  });
  return { id, email };
}
