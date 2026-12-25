import { and, asc, eq, isNotNull, isNull, lte } from "drizzle-orm";
import { db } from "@/server/db/client";
import {
  completions,
  items,
  lists,
  type ItemRow,
  type ItemTag,
} from "@/server/db/schema";
import { isUuid } from "@/lib/ids";
import { sortFocusTasks } from "@/lib/task-order";

export type ReminderItem = {
  id: string;
  listId: string;
  listName: string;
  title: string;
  tag: ItemTag;
  remindAt: Date;
};

export type FocusTask = {
  id: string;
  listId: string;
  listName: string;
  title: string;
  tag: ItemTag;
  remindAt: Date | null;
  skippedAt: Date | null;
  createdAt: Date;
};

type OwnedItemOptions = {
  includeDeleted?: boolean;
  onlyDeleted?: boolean;
};

async function findOwnedItem(
  userId: string,
  itemId: string,
  listId?: string,
  options: OwnedItemOptions = {},
) {
  if (!isUuid(itemId)) return null;
  if (listId !== undefined && !isUuid(listId)) return null;

  const conditions = [
    eq(items.id, itemId),
    eq(lists.userId, userId),
    isNull(lists.deletedAt),
  ];
  if (listId !== undefined) {
    conditions.push(eq(items.listId, listId));
  }
  if (options.onlyDeleted) {
    conditions.push(isNotNull(items.deletedAt));
  } else if (!options.includeDeleted) {
    conditions.push(isNull(items.deletedAt));
  }

  const [row] = await db
    .select({ item: items, listName: lists.name })
    .from(items)
    .innerJoin(lists, eq(items.listId, lists.id))
    .where(and(...conditions))
    .limit(1);

  return row ?? null;
}

async function ownsList(userId: string, listId: string): Promise<boolean> {
  if (!isUuid(listId)) return false;
  const [row] = await db
    .select({ id: lists.id })
    .from(lists)
    .where(
      and(eq(lists.id, listId), eq(lists.userId, userId), isNull(lists.deletedAt)),
    )
    .limit(1);
  return Boolean(row);
}

function datesEqual(a: Date | null, b: Date | null): boolean {
  if (a === null && b === null) return true;
  if (a === null || b === null) return false;
  return a.getTime() === b.getTime();
}

export async function createItem(
  userId: string,
  listId: string,
  input: {
    title: string;
    tag?: ItemTag;
    dueDate?: string | null;
    remindAt?: Date | null;
  },
): Promise<ItemRow | null> {
  if (!(await ownsList(userId, listId))) return null;

  const [row] = await db
    .insert(items)
    .values({
      listId,
      title: input.title,
      tag: input.tag ?? "yellow",
      dueDate: input.dueDate ?? null,
      remindAt: input.remindAt ?? null,
    })
    .returning();

  return row ?? null;
}

export async function updateItem(
  userId: string,
  listId: string,
  itemId: string,
  input: {
    title: string;
    tag: ItemTag;
    dueDate?: string | null;
    remindAt?: Date | null;
  },
): Promise<ItemRow | null> {
  const existing = await findOwnedItem(userId, itemId, listId);
  if (!existing) return null;

  const nextRemindAt =
    input.remindAt === undefined ? existing.item.remindAt : input.remindAt;
  const remindChanged =
    input.remindAt !== undefined && !datesEqual(existing.item.remindAt, input.remindAt);
  const nextRemindedAt = remindChanged ? null : existing.item.remindedAt;
  const nextDueDate =
    input.dueDate === undefined ? existing.item.dueDate : input.dueDate;

  const [row] = await db
    .update(items)
    .set({
      title: input.title,
      tag: input.tag,
      dueDate: nextDueDate,
      remindAt: nextRemindAt,
      remindedAt: nextRemindedAt,
    })
    .where(
      and(
        eq(items.id, itemId),
        eq(items.listId, listId),
        isNull(items.deletedAt),
      ),
    )
    .returning();

  return row ?? null;
}

export async function setItemDone(
  userId: string,
  listId: string,
  itemId: string,
  done: boolean,
  now: Date = new Date(),
): Promise<ItemRow | null> {
  const existing = await findOwnedItem(userId, itemId, listId);
  if (!existing) return null;

  if (existing.item.done === done) {
    return existing.item;
  }

  const row = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(items)
      .set({ done, doneAt: done ? now : null })
      .where(
        and(
          eq(items.id, itemId),
          eq(items.listId, listId),
          isNull(items.deletedAt),
        ),
      )
      .returning();

    if (done) {
      await tx.insert(completions).values({ userId, itemId, completedAt: now });
    } else {
      await tx.delete(completions).where(eq(completions.itemId, itemId));
    }

    return updated ?? null;
  });

  return row;
}

export async function deleteItem(
  userId: string,
  listId: string,
  itemId: string,
): Promise<boolean> {
  const existing = await findOwnedItem(userId, itemId, listId);
  if (!existing) return false;

  const [row] = await db
    .update(items)
    .set({ deletedAt: new Date() })
    .where(
      and(
        eq(items.id, itemId),
        eq(items.listId, listId),
        isNull(items.deletedAt),
      ),
    )
    .returning({ id: items.id });

  return Boolean(row);
}

export async function restoreItem(
  userId: string,
  listId: string,
  itemId: string,
): Promise<ItemRow | null> {
  const existing = await findOwnedItem(userId, itemId, listId, {
    onlyDeleted: true,
  });
  if (!existing) return null;

  const [row] = await db
    .update(items)
    .set({ deletedAt: null })
    .where(and(eq(items.id, itemId), eq(items.listId, listId)))
    .returning();

  return row ?? null;
}

export async function getFocusTasks(userId: string): Promise<FocusTask[]> {
  const rows = await db
    .select({
      id: items.id,
      listId: items.listId,
      listName: lists.name,
      title: items.title,
      tag: items.tag,
      remindAt: items.remindAt,
      skippedAt: items.skippedAt,
      createdAt: items.createdAt,
    })
    .from(items)
    .innerJoin(lists, eq(items.listId, lists.id))
    .where(
      and(
        eq(lists.userId, userId),
        eq(items.done, false),
        isNull(lists.deletedAt),
        isNull(items.deletedAt),
      ),
    );

  return sortFocusTasks(rows);
}

export async function skipFocusTask(
  userId: string,
  listId: string,
  itemId: string,
  now: Date = new Date(),
): Promise<ItemRow | null> {
  const existing = await findOwnedItem(userId, itemId, listId);
  if (!existing || existing.item.done) return null;

  const [row] = await db
    .update(items)
    .set({ skippedAt: now })
    .where(
      and(
        eq(items.id, itemId),
        eq(items.listId, listId),
        isNull(items.deletedAt),
      ),
    )
    .returning();

  return row ?? null;
}

export async function getDueReminders(
  userId: string,
  now: Date = new Date(),
): Promise<ReminderItem[]> {
  const rows = await db
    .select({
      id: items.id,
      listId: items.listId,
      listName: lists.name,
      title: items.title,
      tag: items.tag,
      remindAt: items.remindAt,
    })
    .from(items)
    .innerJoin(lists, eq(items.listId, lists.id))
    .where(
      and(
        eq(lists.userId, userId),
        eq(items.done, false),
        isNull(lists.deletedAt),
        isNull(items.deletedAt),
        isNotNull(items.remindAt),
        lte(items.remindAt, now),
        isNull(items.remindedAt),
      ),
    )
    .orderBy(asc(items.remindAt), asc(items.id));

  return rows.filter((row): row is ReminderItem => row.remindAt !== null);
}

export async function markReminded(
  userId: string,
  itemId: string,
  now: Date = new Date(),
): Promise<boolean> {
  const existing = await findOwnedItem(userId, itemId);
  if (!existing) return false;
  if (existing.item.remindedAt) return true;

  const [row] = await db
    .update(items)
    .set({ remindedAt: now })
    .where(and(eq(items.id, itemId), isNull(items.remindedAt)))
    .returning({ id: items.id });

  return Boolean(row);
}
