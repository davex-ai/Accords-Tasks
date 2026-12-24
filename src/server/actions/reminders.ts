"use server";

import { getSessionUserId } from "@/server/session";
import { getDueReminders, markReminded } from "@/server/data/items";
import { acknowledgeReminderSchema } from "@/lib/validation";
import { actionError, type ActionResult } from "@/lib/action-result";
import { toDueReminderDTO } from "@/lib/serialize";
import type { DueReminderDTO } from "@/lib/types";
import { validationFailure } from "./helpers";

export async function fetchDueRemindersAction(): Promise<ActionResult<DueReminderDTO[]>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  try {
    const reminders = await getDueReminders(userId, new Date());
    return { ok: true, data: reminders.map(toDueReminderDTO) };
  } catch {
    return actionError("Couldn't check reminders. Please try again.");
  }
}

export async function acknowledgeReminderAction(input: {
  itemId: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = acknowledgeReminderSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const acknowledged = await markReminded(userId, parsed.data.itemId, new Date());
    if (!acknowledged) return actionError("Not found");
    return { ok: true, data: { id: parsed.data.itemId } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}
