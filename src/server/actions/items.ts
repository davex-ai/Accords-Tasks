"use server";

import { getSessionUserId } from "@/server/session";
import {
  createItem,
  deleteItem,
  restoreItem,
  setItemDone,
  updateItem,
} from "@/server/data/items";
import {
  clearCompletedItems,
  restoreClearedItems,
} from "@/server/data/lists";
import {
  clearCompletedSchema,
  createItemSchema,
  deleteItemSchema,
  restoreClearedSchema,
  restoreItemSchema,
  setItemDoneSchema,
  updateItemSchema,
} from "@/lib/validation";
import { actionError, type ActionResult } from "@/lib/action-result";
import { toItemDTO } from "@/lib/serialize";
import type { ItemDTO } from "@/lib/types";
import { revalidateListPaths } from "./revalidate";
import { validationFailure } from "./helpers";

export async function createItemAction(input: {
  listId: string;
  title: string;
  tag?: string;
  energy?: string | null;
  dueDate?: string | null;
  remindAt?: string | null;
}): Promise<ActionResult<ItemDTO>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = createItemSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const item = await createItem(userId, parsed.data.listId, {
      title: parsed.data.title,
      tag: parsed.data.tag,
      energy: (parsed.data.energy ?? null) as "low" | "medium" | "high" | null,
      dueDate: parsed.data.dueDate ?? null,
      remindAt: parsed.data.remindAt ?? null,
    });
    if (!item) return actionError("Not found");
    revalidateListPaths(parsed.data.listId);
    return { ok: true, data: toItemDTO(item) };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function updateItemAction(input: {
  listId: string;
  itemId: string;
  title: string;
  tag: string;
  energy?: string | null;
  dueDate?: string | null;
  remindAt?: string | null;
}): Promise<ActionResult<ItemDTO>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = updateItemSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const item = await updateItem(
      userId,
      parsed.data.listId,
      parsed.data.itemId,
      {
        title: parsed.data.title,
        tag: parsed.data.tag,
        energy: (parsed.data.energy ?? null) as "low" | "medium" | "high" | null,
        dueDate: parsed.data.dueDate,
        remindAt: parsed.data.remindAt,
      },
    );
    if (!item) return actionError("Not found");
    revalidateListPaths(parsed.data.listId);
    return { ok: true, data: toItemDTO(item) };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function deleteItemAction(input: {
  listId: string;
  itemId: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = deleteItemSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const deleted = await deleteItem(userId, parsed.data.listId, parsed.data.itemId);
    if (!deleted) return actionError("Not found");
    revalidateListPaths(parsed.data.listId);
    return { ok: true, data: { id: parsed.data.itemId } };
  } catch {
    return actionError("Couldn't delete. Please try again.");
  }
}

export async function restoreItemAction(input: {
  listId: string;
  itemId: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = restoreItemSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const restored = await restoreItem(
      userId,
      parsed.data.listId,
      parsed.data.itemId,
    );
    if (!restored) return actionError("Not found");
    revalidateListPaths(parsed.data.listId);
    return { ok: true, data: { id: restored.id } };
  } catch {
    return actionError("Couldn't undo. Please try again.");
  }
}

export async function setItemDoneAction(input: {
  listId: string;
  itemId: string;
  done: boolean;
}): Promise<ActionResult<{ id: string; done: boolean }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = setItemDoneSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const item = await setItemDone(
      userId,
      parsed.data.listId,
      parsed.data.itemId,
      parsed.data.done,
    );
    if (!item) return actionError("Not found");
    revalidateListPaths(parsed.data.listId);
    return { ok: true, data: { id: item.id, done: item.done } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function clearCompletedAction(input: {
  listId: string;
}): Promise<ActionResult<{ ids: string[] }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = clearCompletedSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const ids = await clearCompletedItems(userId, parsed.data.listId);
    if (!ids) return actionError("Not found");
    revalidateListPaths(parsed.data.listId);
    return { ok: true, data: { ids } };
  } catch {
    return actionError("Couldn't clear completed tasks. Please try again.");
  }
}

export async function restoreClearedAction(input: {
  listId: string;
  itemIds: string[];
}): Promise<ActionResult<{ ids: string[] }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = restoreClearedSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const ids = await restoreClearedItems(
      userId,
      parsed.data.listId,
      parsed.data.itemIds,
    );
    if (!ids || ids.length === 0) return actionError("Not found");
    revalidateListPaths(parsed.data.listId);
    return { ok: true, data: { ids } };
  } catch {
    return actionError("Couldn't undo. Please try again.");
  }
}
