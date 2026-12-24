"use server";

import { getSessionUserId } from "@/server/session";
import {
  createItem,
  deleteItem,
  setItemDone,
  updateItem,
} from "@/server/data/items";
import {
  createItemSchema,
  deleteItemSchema,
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
