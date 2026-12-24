"use server";

import { getSessionUserId } from "@/server/session";
import { setItemDone, skipFocusTask } from "@/server/data/items";
import { focusItemSchema } from "@/lib/validation";
import { actionError, type ActionResult } from "@/lib/action-result";
import { revalidateListPaths } from "./revalidate";
import { validationFailure } from "./helpers";

export async function completeFocusTaskAction(input: {
  listId: string;
  itemId: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = focusItemSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const item = await setItemDone(
      userId,
      parsed.data.listId,
      parsed.data.itemId,
      true,
    );
    if (!item) return actionError("Not found");
    revalidateListPaths(parsed.data.listId);
    return { ok: true, data: { id: item.id } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function skipFocusTaskAction(input: {
  listId: string;
  itemId: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = focusItemSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const item = await skipFocusTask(userId, parsed.data.listId, parsed.data.itemId);
    if (!item) return actionError("Not found");
    revalidateListPaths(parsed.data.listId);
    return { ok: true, data: { id: item.id } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}
