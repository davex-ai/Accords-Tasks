"use server";

import { getSessionUserId } from "@/server/session";
import { setSnooze } from "@/server/data/items";
import { actionError, type ActionResult } from "@/lib/action-result";
import { isUuid } from "@/lib/ids";

export async function snoozeAction(input: {
  listId: string;
  itemId: string;
  minutes: number;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  if (!isUuid(input.listId) || !isUuid(input.itemId)) return actionError("Not found");
  const until = new Date(Date.now() + input.minutes * 60_000);
  try {
    const item = await setSnooze(userId, input.listId, input.itemId, until);
    if (!item) return actionError("Not found");
    return { ok: true, data: { id: item.id } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function snoozeUntilTomorrowAction(input: {
  listId: string;
  itemId: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  if (!isUuid(input.listId) || !isUuid(input.itemId)) return actionError("Not found");
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  try {
    const item = await setSnooze(userId, input.listId, input.itemId, tomorrow);
    if (!item) return actionError("Not found");
    return { ok: true, data: { id: item.id } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}
