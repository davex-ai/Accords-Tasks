import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { items, lists } from "@/server/db/schema";
import { isUuid } from "@/lib/ids";

export type ListSummary = {
  id: string;
  name: string;
  createdAt: Date;
  openCount: number;
};

export async function getLists(userId: string): Promise<ListSummary[]> {
  const rows = await db
    .select({
      id: lists.id,
      name: lists.name,
      createdAt: lists.createdAt,
      openCount: sql<number>`count(${items.id})::int`,
    })
    .from(lists)
    .leftJoin(items, and(eq(items.listId, lists.id), eq(items.done, false)))
    .where(eq(lists.userId, userId))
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
    .where(and(eq(lists.id, listId), eq(lists.userId, userId)))
    .limit(1);

  if (!list) return null;

  const listItems = await db
    .select()
    .from(items)
    .where(eq(items.listId, listId))
    .orderBy(asc(items.done), asc(items.createdAt), asc(items.id));

  const openCount = listItems.filter((item) => !item.done).length;

  return {
    list: { ...list, openCount },
    items: listItems,
  };
}

export async function createList(userId: string, name: string): Promise<ListSummary | null> {
  const [row] = await db
    .insert(lists)
    .values({ userId, name })
    .returning({
      id: lists.id,
      name: lists.name,
      createdAt: lists.createdAt,
    });

  if (!row) return null;
  return { ...row, openCount: 0 };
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
    .where(and(eq(lists.id, listId), eq(lists.userId, userId)))
    .returning({
      id: lists.id,
      name: lists.name,
      createdAt: lists.createdAt,
    });

  if (!row) return null;
  return { ...row, openCount: 0 };
}

export async function deleteList(userId: string, listId: string): Promise<boolean> {
  if (!isUuid(listId)) return false;

  const [row] = await db
    .delete(lists)
    .where(and(eq(lists.id, listId), eq(lists.userId, userId)))
    .returning({ id: lists.id });

  return Boolean(row);
}
