"use server";

import { getSessionUserId } from "@/server/session";
import { getOrCreateChecklist } from "@/server/data/lists";
import { db } from "@/server/db/client";
import { items } from "@/server/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import { actionError, type ActionResult } from "@/lib/action-result";

export async function resetChecklistAction(): Promise<ActionResult<{ ok: boolean }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  try {
    const list = await getOrCreateChecklist(userId);
    if (!list) return actionError("Couldn't save. Please try again.");
    await db
      .update(items)
      .set({ done: false, doneAt: null })
      .where(and(eq(items.listId, list.id), isNull(items.deletedAt)));
    return { ok: true, data: { ok: true } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}
