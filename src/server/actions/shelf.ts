"use server";

import { getSessionUserId } from "@/server/session";
import { shelveItem, unshelveItem, getShelvedItems } from "@/server/data/items";
import { actionError, type ActionResult } from "@/lib/action-result";
import { revalidateListPaths } from "./revalidate";
import { isUuid } from "@/lib/ids";

export async function shelveItemAction(input: {
  listId: string;
  itemId: string;
  until: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  if (!isUuid(input.listId) || !isUuid(input.itemId)) return actionError("Not found");
  try {
    const item = await shelveItem(userId, input.listId, input.itemId, input.until);
    if (!item) return actionError("Not found");
    revalidateListPaths(input.listId);
    return { ok: true, data: { id: item.id } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function unshelveItemAction(input: {
  listId: string;
  itemId: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  if (!isUuid(input.listId) || !isUuid(input.itemId)) return actionError("Not found");
  try {
    const item = await unshelveItem(userId, input.listId, input.itemId);
    if (!item) return actionError("Not found");
    revalidateListPaths(input.listId);
    return { ok: true, data: { id: item.id } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function listShelvedAction(): Promise<ActionResult<string[]>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  try {
    const items = await getShelvedItems(userId);
    return { ok: true, data: items.map((item) => item.id) };
  } catch {
    return actionError("Couldn't load. Please try again.");
  }
}
