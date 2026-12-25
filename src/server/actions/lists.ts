"use server";

import { getSessionUserId } from "@/server/session";
import {
  createList,
  deleteList,
  renameList,
  restoreList,
} from "@/server/data/lists";
import {
  createListSchema,
  deleteListSchema,
  renameListSchema,
  restoreListSchema,
} from "@/lib/validation";
import { actionError, type ActionResult } from "@/lib/action-result";
import { toListDTO } from "@/lib/serialize";
import type { ListDTO } from "@/lib/types";
import { revalidateListsPaths } from "./revalidate";
import { validationFailure } from "./helpers";

export async function createListAction(input: {
  name: string;
  kind?: "normal" | "inbox" | "checklist";
}): Promise<ActionResult<ListDTO>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = createListSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const list = await createList(userId, parsed.data.name, input.kind ?? "normal");
    if (!list) return actionError("Couldn't save. Please try again.");
    revalidateListsPaths();
    return { ok: true, data: toListDTO(list) };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function renameListAction(input: {
  listId: string;
  name: string;
}): Promise<ActionResult<ListDTO>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = renameListSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const list = await renameList(userId, parsed.data.listId, parsed.data.name);
    if (!list) return actionError("Not found");
    revalidateListsPaths();
    return { ok: true, data: toListDTO(list) };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function deleteListAction(input: {
  listId: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = deleteListSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const deleted = await deleteList(userId, parsed.data.listId);
    if (!deleted) return actionError("Not found");
    revalidateListsPaths();
    return { ok: true, data: { id: parsed.data.listId } };
  } catch {
    return actionError("Couldn't delete. Please try again.");
  }
}

export async function restoreListAction(input: {
  listId: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = restoreListSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const restored = await restoreList(userId, parsed.data.listId);
    if (!restored) return actionError("Not found");
    revalidateListsPaths();
    return { ok: true, data: { id: parsed.data.listId } };
  } catch {
    return actionError("Couldn't undo. Please try again.");
  }
}
