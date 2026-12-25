import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { items } from "@/server/db/schema";
import {
  createItem,
  deleteItem,
  getDueReminders,
  getFocusTasks,
  markReminded,
  setItemDone,
  skipFocusTask,
  updateItem,
} from "@/server/data/items";
import {
  createList,
  deleteList,
  getListWithItems,
  getLists,
  renameList,
} from "@/server/data/lists";
import { createTestUser } from "./helpers";

describe("ownership and data rules", () => {
  it("prevents user B from reading or changing anything belonging to user A", async () => {
    const userA = await createTestUser("alice");
    const userB = await createTestUser("bob");

    const listA = await createList(userA.id, "Alice's list");
    if (!listA) throw new Error("list not created");
    const itemA = await createItem(userA.id, listA.id, {
      title: "Alice's task",
      tag: "red",
      remindAt: new Date(Date.now() - 60_000),
    });
    if (!itemA) throw new Error("item not created");

    expect(await getLists(userB.id)).toEqual([]);
    expect(await getListWithItems(userB.id, listA.id)).toBeNull();
    expect(await renameList(userB.id, listA.id, "Stolen")).toBeNull();
    expect(await deleteList(userB.id, listA.id)).toBe(false);
    expect(
      await createItem(userB.id, listA.id, { title: "Injected", tag: "green" }),
    ).toBeNull();
    expect(
      await updateItem(userB.id, listA.id, itemA.id, {
        title: "Stolen",
        tag: "green",
        remindAt: null,
      }),
    ).toBeNull();
    expect(await setItemDone(userB.id, listA.id, itemA.id, true)).toBeNull();
    expect(await skipFocusTask(userB.id, listA.id, itemA.id)).toBeNull();
    expect(await deleteItem(userB.id, listA.id, itemA.id)).toBe(false);
    expect(await markReminded(userB.id, itemA.id)).toBe(false);
    expect(await getFocusTasks(userB.id)).toEqual([]);
    expect(await getDueReminders(userB.id)).toEqual([]);

    // B cannot reach A's item even through B's own list id.
    const listB = await createList(userB.id, "Bob's list");
    if (!listB) throw new Error("list B not created");
    expect(
      await updateItem(userB.id, listB.id, itemA.id, {
        title: "Stolen",
        tag: "green",
        remindAt: null,
      }),
    ).toBeNull();
    expect(await setItemDone(userB.id, listB.id, itemA.id, true)).toBeNull();
    expect(await deleteItem(userB.id, listB.id, itemA.id)).toBe(false);
    expect(await skipFocusTask(userB.id, listB.id, itemA.id)).toBeNull();

    const after = await getListWithItems(userA.id, listA.id);
    expect(after?.items).toHaveLength(1);
    expect(after?.items[0]).toMatchObject({
      id: itemA.id,
      title: "Alice's task",
      tag: "red",
      done: false,
      skippedAt: null,
      remindedAt: null,
    });
  });

  it("deletes a list's items when the list is deleted", async () => {
    const user = await createTestUser("cascade");
    const list = await createList(user.id, "Temporary");
    if (!list) throw new Error("list not created");
    expect(await createItem(user.id, list.id, { title: "One", tag: "yellow" })).not.toBeNull();
    expect(await createItem(user.id, list.id, { title: "Two", tag: "green" })).not.toBeNull();

    expect(await deleteList(user.id, list.id)).toBe(true);
    expect(await getListWithItems(user.id, list.id)).toBeNull();
    expect(await getLists(user.id)).toEqual([]);

    // Soft delete keeps rows for undo, but every item is marked deleted.
    const leftover = await db.select().from(items).where(eq(items.listId, list.id));
    expect(leftover).toHaveLength(2);
    expect(leftover.every((item) => item.deletedAt !== null)).toBe(true);
  });

  it("moves done items to the bottom and counts only open items", async () => {
    const user = await createTestUser("sorting");
    const list = await createList(user.id, "Sorting");
    if (!list) throw new Error("list not created");

    const first = await createItem(user.id, list.id, { title: "First open", tag: "yellow" });
    const done = await createItem(user.id, list.id, { title: "Done task", tag: "red" });
    const second = await createItem(user.id, list.id, { title: "Second open", tag: "green" });
    if (!first || !done || !second) throw new Error("items not created");

    await db
      .update(items)
      .set({ createdAt: new Date("2026-01-01T10:00:00.000Z") })
      .where(eq(items.id, first.id));
    await db
      .update(items)
      .set({ createdAt: new Date("2026-01-01T09:00:00.000Z") })
      .where(eq(items.id, done.id));
    await db
      .update(items)
      .set({ createdAt: new Date("2026-01-01T11:00:00.000Z") })
      .where(eq(items.id, second.id));

    expect(await setItemDone(user.id, list.id, done.id, true)).not.toBeNull();

    const detail = await getListWithItems(user.id, list.id);
    expect(detail?.list.openCount).toBe(2);
    expect(detail?.items.map((item) => item.title)).toEqual([
      "First open",
      "Second open",
      "Done task",
    ]);

    const summaries = await getLists(user.id);
    expect(summaries[0]?.openCount).toBe(2);

    expect(await setItemDone(user.id, list.id, done.id, false)).not.toBeNull();
    const reopened = await getListWithItems(user.id, list.id);
    expect(reopened?.list.openCount).toBe(3);
  });

  it("shows list and item ids only to their owner", async () => {
    const userA = await createTestUser("owner-a");
    const userB = await createTestUser("owner-b");
    const listA = await createList(userA.id, "A list");
    if (!listA) throw new Error("list not created");
    const listB = await createList(userB.id, "B list");
    if (!listB) throw new Error("list not created");

    expect((await getLists(userA.id)).map((l) => l.id)).toEqual([listA.id]);
    expect((await getLists(userB.id)).map((l) => l.id)).toEqual([listB.id]);
  });
});
