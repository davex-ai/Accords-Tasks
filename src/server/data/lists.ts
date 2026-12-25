import { and, asc, eq, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { items, lists } from "@/server/db/schema";
import { isUuid } from "@/lib/ids";
import { todayLocalDate } from "@/lib/dates";

export type ListSummary = {
  id: string;
  name: string;
  createdAt: Date;
  openCount: number;
};

export async function getLists(userId: string): Promise<ListSummary[]> {
  const today = todayLocalDate();
  const rows = await db
    .select({
      id: lists.id,
      name: lists.name,
      createdAt: lists.createdAt,
      openCount: sql<number>`count(${items.id})::int`,
    })
    .from(lists)
    .leftJoin(
      items,
      and(
        eq(items.listId, lists.id),
        eq(items.done, false),
        isNull(items.deletedAt),
        or(isNull(items.shelvedUntil), lte(items.shelvedUntil, today)),
      ),
    )
    .where(and(eq(lists.userId, userId), isNull(lists.deletedAt)))
    .groupBy(lists.id, lists.name, lists.createdAt)
    .orderBy(asc(lists.createdAt), asc(lists.id));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    createdAt: row.createdAt,
    openCount: Number(row.openCount),
  }));
}

export async function getListWithItems(userId: string, listId: string) {
  if (!isUuid(listId)) return null;

  const [list] = await db
    .select({
      id: lists.id,
      name: lists.name,
      createdAt: lists.createdAt,
    })
    .from(lists)
    .where(
      and(eq(lists.id, listId), eq(lists.userId, userId), isNull(lists.deletedAt)),
    )
    .limit(1);

  if (!list) return null;

  const today = todayLocalDate();
  const listItems = await db
    .select()
    .from(items)
    .where(
      and(
        eq(items.listId, listId),
        isNull(items.deletedAt),
        or(isNull(items.shelvedUntil), lte(items.shelvedUntil, today)),
      ),
    )
    .orderBy(asc(items.done), asc(items.createdAt), asc(items.id));

  const openCount = listItems.filter((item) => !item.done).length;

  return {
    list: { ...list, openCount },
    items: listItems,
  };
}

export async function createList(
  userId: string,
  name: string,
  kind: "normal" | "inbox" | "checklist" = "normal",
): Promise<ListSummary | null> {
  const [row] = await db
    .insert(lists)
    .values({ userId, name, kind })
    .returning({
      id: lists.id,
      name: lists.name,
      createdAt: lists.createdAt,
    });

  if (!row) return null;
  return { ...row, openCount: 0 };
}

export async function getOrCreateInbox(userId: string): Promise<ListSummary | null> {
  const [existing] = await db
    .select({ id: lists.id, name: lists.name, createdAt: lists.createdAt })
    .from(lists)
    .where(and(eq(lists.userId, userId), eq(lists.kind, "inbox"), isNull(lists.deletedAt)))
    .limit(1);
  if (existing) {
    return { ...existing, openCount: 0 };
  }
  return createList(userId, "Inbox", "inbox");
}

export async function getOrCreateChecklist(userId: string): Promise<ListSummary | null> {
  const [existing] = await db
    .select({ id: lists.id, name: lists.name, createdAt: lists.createdAt })
    .from(lists)
    .where(and(eq(lists.userId, userId), eq(lists.kind, "checklist"), isNull(lists.deletedAt)))
    .limit(1);
  if (existing) {
    return { ...existing, openCount: 0 };
  }
  return createList(userId, "Leaving home", "checklist");
}

export async function renameList(
  userId: string,
  listId: string,
  name: string,
): Promise<ListSummary | null> {
  if (!isUuid(listId)) return null;

  const [row] = await db
    .update(lists)
    .set({ name })
    .where(
      and(eq(lists.id, listId), eq(lists.userId, userId), isNull(lists.deletedAt)),
    )
    .returning({
      id: lists.id,
      name: lists.name,
      createdAt: lists.createdAt,
    });

  if (!row) return null;
  return { ...row, openCount: 0 };
}

/** Soft-deletes a list and its items so the user can undo for a short time. */
export async function deleteList(userId: string, listId: string): Promise<boolean> {
  if (!isUuid(listId)) return false;

  const [list] = await db
    .select({ id: lists.id })
    .from(lists)
    .where(
      and(eq(lists.id, listId), eq(lists.userId, userId), isNull(lists.deletedAt)),
    )
    .limit(1);
  if (!list) return false;

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(items)
      .set({ deletedAt: now })
      .where(and(eq(items.listId, listId), isNull(items.deletedAt)));
    await tx.update(lists).set({ deletedAt: now }).where(eq(lists.id, listId));
  });

  return true;
}

export async function restoreList(userId: string, listId: string): Promise<boolean> {
  if (!isUuid(listId)) return false;

  const [list] = await db
    .select({ id: lists.id, deletedAt: lists.deletedAt })
    .from(lists)
    .where(
      and(eq(lists.id, listId), eq(lists.userId, userId), isNotNull(lists.deletedAt)),
    )
    .limit(1);
  if (!list || !list.deletedAt) return false;

  const deletedAt = list.deletedAt;
  await db.transaction(async (tx) => {
    await tx
      .update(items)
      .set({ deletedAt: null })
      .where(and(eq(items.listId, listId), eq(items.deletedAt, deletedAt)));
    await tx.update(lists).set({ deletedAt: null }).where(eq(lists.id, listId));
  });

  return true;
}

/** Soft-deletes every done item in a list. Returns the cleared item ids. */
export async function clearCompletedItems(
  userId: string,
  listId: string,
): Promise<string[] | null> {
  if (!isUuid(listId)) return null;

  const [list] = await db
    .select({ id: lists.id })
    .from(lists)
    .where(
      and(eq(lists.id, listId), eq(lists.userId, userId), isNull(lists.deletedAt)),
    )
    .limit(1);
  if (!list) return null;

  const now = new Date();
  const rows = await db
    .update(items)
    .set({ deletedAt: now })
    .where(
      and(
        eq(items.listId, listId),
        eq(items.done, true),
        isNull(items.deletedAt),
      ),
    )
    .returning({ id: items.id });

  return rows.map((row) => row.id);
}

/** Restores items that were just cleared. Returns the restored item ids. */
export async function restoreClearedItems(
  userId: string,
  listId: string,
  itemIds: string[],
): Promise<string[] | null> {
  if (!isUuid(listId)) return null;
  const validIds = itemIds.filter(isUuid);
  if (validIds.length === 0) return null;

  const [list] = await db
    .select({ id: lists.id })
    .from(lists)
    .where(
      and(eq(lists.id, listId), eq(lists.userId, userId), isNull(lists.deletedAt)),
    )
    .limit(1);
  if (!list) return null;

  const rows = await db
    .update(items)
    .set({ deletedAt: null })
    .where(
      and(
        eq(items.listId, listId),
        inArray(items.id, validIds),
        eq(items.done, true),
        isNotNull(items.deletedAt),
      ),
    )
    .returning({ id: items.id });

  return rows.map((row) => row.id);
}
