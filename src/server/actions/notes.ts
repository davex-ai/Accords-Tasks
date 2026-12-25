"use server";

import { getSessionUserId } from "@/server/session";
import { setResumeNote } from "@/server/data/items";
import { actionError, type ActionResult } from "@/lib/action-result";
import { isUuid } from "@/lib/ids";

export async function setResumeNoteAction(input: {
  listId: string;
  itemId: string;
  note: string | null;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  if (!isUuid(input.listId) || !isUuid(input.itemId)) return actionError("Not found");
  try {
    const item = await setResumeNote(userId, input.listId, input.itemId, input.note);
    if (!item) return actionError("Not found");
    return { ok: true, data: { id: item.id } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}
