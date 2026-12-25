import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db/client";
import { items, lists, recordings } from "@/server/db/schema";
import { isUuid } from "@/lib/ids";

async function ownsItem(userId: string, itemId: string): Promise<boolean> {
  if (!isUuid(itemId)) return false;
  const [row] = await db
    .select({ id: items.id })
    .from(items)
    .innerJoin(lists, eq(items.listId, lists.id))
    .where(
      and(
        eq(items.id, itemId),
        eq(lists.userId, userId),
        isNull(lists.deletedAt),
        isNull(items.deletedAt),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function saveRecording(
  userId: string,
  itemId: string,
  mimeType: string,
  audio: Buffer,
): Promise<boolean> {
  if (!(await ownsItem(userId, itemId))) return false;
  await db
    .insert(recordings)
    .values({ userId, itemId, mimeType, audio })
    .onConflictDoUpdate({
      target: recordings.itemId,
      set: { mimeType, audio, userId },
    });
  return true;
}

export async function getRecording(userId: string, itemId: string) {
  if (!(await ownsItem(userId, itemId))) return null;
  const [row] = await db
    .select()
    .from(recordings)
    .where(and(eq(recordings.itemId, itemId), eq(recordings.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function deleteRecording(userId: string, itemId: string): Promise<boolean> {
  if (!(await ownsItem(userId, itemId))) return false;
  const [row] = await db
    .delete(recordings)
    .where(and(eq(recordings.itemId, itemId), eq(recordings.userId, userId)))
    .returning({ id: recordings.id });
  return Boolean(row);
}
