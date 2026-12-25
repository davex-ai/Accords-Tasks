"use server";

import { getSessionUserId } from "@/server/session";
import { setShowGarden, setShowPip, setUserTheme } from "@/server/data/settings";
import { setThemeSchema } from "@/lib/validation";
import { actionError, type ActionResult } from "@/lib/action-result";
import type { ThemePreference } from "@/lib/types";
import { revalidatePath } from "next/cache";
import { validationFailure } from "./helpers";

export async function setThemeAction(input: {
  theme: string;
}): Promise<ActionResult<{ theme: ThemePreference }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = setThemeSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const theme = await setUserTheme(userId, parsed.data.theme);
    revalidatePath("/", "layout");
    return { ok: true, data: { theme } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function setShowGardenAction(input: {
  value: boolean;
}): Promise<ActionResult<{ ok: boolean }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  try {
    await setShowGarden(userId, input.value);
    return { ok: true, data: { ok: true } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function setShowPipAction(input: {
  value: boolean;
}): Promise<ActionResult<{ ok: boolean }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  try {
    await setShowPip(userId, input.value);
    return { ok: true, data: { ok: true } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}
