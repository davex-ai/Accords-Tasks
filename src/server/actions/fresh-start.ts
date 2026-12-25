"use server";

import { getSessionUserId } from "@/server/session";
import { freshStart } from "@/server/data/items";
import { actionError, type ActionResult } from "@/lib/action-result";
import { revalidateListsPaths } from "./revalidate";

export async function freshStartAction(): Promise<ActionResult<{ ids: string[] }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  try {
    const items = await freshStart(userId);
    revalidateListsPaths();
    return { ok: true, data: { ids: items.map((item) => item.id) } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}
