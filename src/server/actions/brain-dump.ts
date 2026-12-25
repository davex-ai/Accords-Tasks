"use server";

import { getSessionUserId } from "@/server/session";
import { getOrCreateInbox } from "@/server/data/lists";
import { createItem } from "@/server/data/items";
import { actionError, type ActionResult } from "@/lib/action-result";
import { revalidateListsPaths } from "./revalidate";

export async function brainDumpAction(input: {
  text: string;
}): Promise<ActionResult<{ listId: string; itemIds: string[] }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const lines = input.text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return actionError("Enter at least one thought.");
  }

  try {
    const inbox = await getOrCreateInbox(userId);
    if (!inbox) return actionError("Couldn't save. Please try again.");
    const itemIds: string[] = [];
    for (const line of lines) {
      const item = await createItem(userId, inbox.id, { title: line, tag: "yellow" });
      if (item) itemIds.push(item.id);
    }
    revalidateListsPaths();
    return { ok: true, data: { listId: inbox.id, itemIds } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}
