"use server";

import { getSessionUserId } from "@/server/session";
import { pickForMe } from "@/server/data/items";
import { actionError, type ActionResult } from "@/lib/action-result";
import { toFocusTaskDTO } from "@/lib/serialize";

export async function pickForMeAction(input: {
  energy: "low" | "medium" | "high" | null;
}): Promise<ActionResult<ReturnType<typeof toFocusTaskDTO> | null>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  try {
    const task = await pickForMe(userId, input.energy);
    if (!task) return { ok: true, data: null };
    return { ok: true, data: toFocusTaskDTO(task) };
  } catch {
    return actionError("Couldn't pick. Please try again.");
  }
}
