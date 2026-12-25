"use server";

import { getSessionUserId } from "@/server/session";
import { setItemToday, clearItemToday } from "@/server/data/items";
import { actionError, type ActionResult } from "@/lib/action-result";
import { revalidateListPaths } from "./revalidate";
import { isUuid } from "@/lib/ids";

export async function setTodayAction(input: {
  listId: string;
  itemId: string;
  date: string | null;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  if (!isUuid(input.listId) || !isUuid(input.itemId)) return actionError("Not found");
  try {
    const item = await setItemToday(userId, input.listId, input.itemId, input.date);
    if (!item) return actionError("Not found");
    revalidateListPaths(input.listId);
    return { ok: true, data: { id: item.id } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function clearTodayAction(input: {
  listId: string;
  itemId: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  if (!isUuid(input.listId) || !isUuid(input.itemId)) return actionError("Not found");
  try {
    const item = await clearItemToday(userId, input.listId, input.itemId);
    if (!item) return actionError("Not found");
    revalidateListPaths(input.listId);
    return { ok: true, data: { id: item.id } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}
