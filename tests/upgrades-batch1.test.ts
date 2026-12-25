import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

vi.mock("@/server/session", () => ({
  getSessionUserId: vi.fn(),
}));

import { getSessionUserId } from "@/server/session";
import { createTestUser } from "./helpers";
import { db } from "@/server/db/client";
import { completions, items } from "@/server/db/schema";
import {
  clearCompletedItems,
  createList,
  deleteList,
  getListWithItems,
  getLists,
  restoreClearedItems,
  restoreList,
} from "@/server/data/lists";
import {
  createItem,
  deleteItem,
  getDueReminders,
  getFocusTasks,
  restoreItem,
  setItemDone,
} from "@/server/data/items";
import { getUserTheme, setUserTheme } from "@/server/data/settings";
import {
  clearCompletedAction,
  createItemAction,
  restoreClearedAction,
  restoreItemAction,
  setItemDoneAction,
  updateItemAction,
} from "@/server/actions/items";
import {
  createListAction,
  deleteListAction,
  restoreListAction,
} from "@/server/actions/lists";
import { setThemeAction } from "@/server/actions/settings";
import { formatLocalDate, isPastDue, todayLocalDate } from "@/lib/dates";

const mockedGetSessionUserId = vi.mocked(getSessionUserId);
const unknownId = "11111111-1111-4111-8111-111111111111";

describe("due date helpers", () => {
  it("marks only open items before the local date as past due", () => {
    expect(isPastDue("2026-01-01", true, "2026-01-02")).toBe(true);
    expect(isPastDue("2026-01-02", true, "2026-01-02")).toBe(false);
    expect(isPastDue("2026-01-03", true, "2026-01-02")).toBe(false);
    expect(isPastDue("2026-01-01", false, "2026-01-02")).toBe(false);
    expect(isPastDue(null, true, "2026-01-02")).toBe(false);
  });

  it("formats and reads local calendar dates without timezone drift", () => {
    expect(formatLocalDate("2026-03-05")).toBe("5 Mar 2026");
    expect(todayLocalDate(new Date(2026, 2, 5, 23, 30))).toBe("2026-03-05");
    expect(todayLocalDate(new Date(2026, 0, 1, 0, 5))).toBe("2026-01-01");
  });
});

describe("batch 1 data rules: undo, soft delete, due dates, theme", () => {
  it("soft deletes an item, hides it everywhere, and restores it", async () => {
    const user = await createTestUser("undo-item");
    const other = await createTestUser("other");
    const list = await createList(user.id, "Home");
    if (!list) throw new Error("list not created");
    const open = await createItem(user.id, list.id, {
      title: "Open task",
      tag: "yellow",
      dueDate: "2026-01-15",
      remindAt: new Date(Date.now() - 60_000),
    });
    const done = await createItem(user.id, list.id, {
      title: "Done task",
      tag: "green",
    });
    if (!open || !done) throw new Error("items not created");

    expect(await setItemDone(user.id, list.id, done.id, true)).not.toBeNull();
    const [doneRow] = await db.select().from(items).where(eq(items.id, done.id));
    expect(doneRow.doneAt).not.toBeNull();
    const doneCompletions = await db
      .select()
      .from(completions)
      .where(eq(completions.itemId, done.id));
    expect(doneCompletions).toHaveLength(1);

    // Marking not done clears done_at and removes the completion.
    await setItemDone(user.id, list.id, done.id, false);
    const [reopened] = await db.select().from(items).where(eq(items.id, done.id));
    expect(reopened.doneAt).toBeNull();
    expect(
      await db.select().from(completions).where(eq(completions.itemId, done.id)),
    ).toHaveLength(0);

    expect(await deleteItem(user.id, list.id, open.id)).toBe(true);
    const hidden = await getListWithItems(user.id, list.id);
    expect(hidden?.items.map((item) => item.id)).toEqual([done.id]);
    expect(hidden?.list.openCount).toBe(1);
    expect((await getLists(user.id))[0]?.openCount).toBe(1);
    expect((await getFocusTasks(user.id)).map((task) => task.id)).toEqual([done.id]);
    expect(await getDueReminders(user.id)).toEqual([]);

    // Another user cannot restore it.
    expect(await restoreItem(other.id, list.id, open.id)).toBeNull();

    const restored = await restoreItem(user.id, list.id, open.id);
    expect(restored?.id).toBe(open.id);
    expect(restored?.dueDate).toBe("2026-01-15");
    const visible = await getListWithItems(user.id, list.id);
    expect(visible?.items).toHaveLength(2);
    expect(await getDueReminders(user.id)).toHaveLength(1);
  });

  it("soft deletes a list with its items and restores both", async () => {
    const user = await createTestUser("undo-list");
    const other = await createTestUser("other-list");
    const list = await createList(user.id, "Temporary");
    if (!list) throw new Error("list not created");
    const one = await createItem(user.id, list.id, {
      title: "One",
      tag: "yellow",
      remindAt: new Date(Date.now() - 60_000),
    });
    const two = await createItem(user.id, list.id, { title: "Two", tag: "red" });
    if (!one || !two) throw new Error("items not created");

    expect(await deleteList(user.id, list.id)).toBe(true);
    expect(await getLists(user.id)).toEqual([]);
    expect(await getListWithItems(user.id, list.id)).toBeNull();
    expect(await getFocusTasks(user.id)).toEqual([]);
    expect(await getDueReminders(user.id)).toEqual([]);

    expect(await restoreList(other.id, list.id)).toBe(false);
    expect(await restoreList(user.id, list.id)).toBe(true);
    expect((await getLists(user.id)).map((l) => l.id)).toEqual([list.id]);
    const restored = await getListWithItems(user.id, list.id);
    expect(restored?.items.map((item) => item.title).sort()).toEqual(["One", "Two"]);
    expect(await getFocusTasks(user.id)).toHaveLength(2);
  });

  it("clear completed hides only done items in that list and can be undone", async () => {
    const user = await createTestUser("clear");
    const other = await createTestUser("other-clear");
    const list = await createList(user.id, "Work");
    const otherList = await createList(user.id, "Personal");
    if (!list || !otherList) throw new Error("lists not created");

    const open = await createItem(user.id, list.id, { title: "Open", tag: "yellow" });
    const done1 = await createItem(user.id, list.id, { title: "Done 1", tag: "green" });
    const done2 = await createItem(user.id, list.id, { title: "Done 2", tag: "green" });
    const otherDone = await createItem(user.id, otherList.id, {
      title: "Other done",
      tag: "green",
    });
    if (!open || !done1 || !done2 || !otherDone) throw new Error("items not created");
    await setItemDone(user.id, list.id, done1.id, true);
    await setItemDone(user.id, list.id, done2.id, true);
    await setItemDone(user.id, otherList.id, otherDone.id, true);

    expect(await clearCompletedItems(other.id, list.id)).toBeNull();
    const cleared = await clearCompletedItems(user.id, list.id);
    expect(cleared?.sort()).toEqual([done1.id, done2.id].sort());

    const afterClear = await getListWithItems(user.id, list.id);
    expect(afterClear?.items.map((item) => item.id)).toEqual([open.id]);
    expect(afterClear?.list.openCount).toBe(1);
    const otherDetail = await getListWithItems(user.id, otherList.id);
    expect(otherDetail?.items.map((item) => item.id)).toEqual([otherDone.id]);

    expect(await restoreClearedItems(other.id, list.id, [done1.id, done2.id])).toBeNull();
    const restored = await restoreClearedItems(user.id, list.id, [done1.id, done2.id]);
    expect(restored?.sort()).toEqual([done1.id, done2.id].sort());
    const afterUndo = await getListWithItems(user.id, list.id);
    expect(afterUndo?.items).toHaveLength(3);
  });

  it("stores due dates and theme per user", async () => {
    const userA = await createTestUser("theme-a");
    const userB = await createTestUser("theme-b");
    const list = await createList(userA.id, "Dates");
    if (!list) throw new Error("list not created");
    const item = await createItem(userA.id, list.id, {
      title: "Dated",
      tag: "yellow",
      dueDate: "2026-03-01",
    });
    expect(item?.dueDate).toBe("2026-03-01");

    expect(await getUserTheme(userA.id)).toBe("system");
    expect(await setUserTheme(userA.id, "dark")).toBe("dark");
    expect(await getUserTheme(userA.id)).toBe("dark");
    expect(await getUserTheme(userB.id)).toBe("system");
  });
});

describe("batch 1 server actions", () => {
  let userA: { id: string; email: string };

  beforeEach(async () => {
    mockedGetSessionUserId.mockReset();
    userA = await createTestUser("alice");
    mockedGetSessionUserId.mockResolvedValue(userA.id);
  });

  it("validates due dates, theme, and undo ids", async () => {
    const listResult = await createListAction({ name: "Home" });
    if (!listResult.ok) throw new Error("list not created");
    const listId = listResult.data.id;

    for (const dueDate of ["2026-02-30", "tomorrow", "2026-1-1"]) {
      expect(
        (await createItemAction({ listId, title: "Task", tag: "yellow", dueDate })).ok,
      ).toBe(false);
    }
    const created = await createItemAction({
      listId,
      title: "Dated task",
      tag: "yellow",
      dueDate: "2026-02-28",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) throw new Error("item not created");
    expect(created.data.dueDate).toBe("2026-02-28");

    expect(
      (
        await updateItemAction({
          listId,
          itemId: created.data.id,
          title: "Dated task",
          tag: "yellow",
          dueDate: "not-a-date",
        })
      ).ok,
    ).toBe(false);

    expect((await clearCompletedAction({ listId: "bad" })).ok).toBe(false);
    expect(
      (await restoreClearedAction({ listId, itemIds: [] })).ok,
    ).toBe(false);
    expect(
      (await restoreItemAction({ listId, itemId: unknownId })).ok,
    ).toBe(false);
    expect((await restoreListAction({ listId: unknownId })).ok).toBe(false);
    expect((await setThemeAction({ theme: "purple" })).ok).toBe(false);
    const savedTheme = await setThemeAction({ theme: "light" });
    expect(savedTheme.ok).toBe(true);
    expect(await getUserTheme(userA.id)).toBe("light");
  });

  it("returns Not found when another user tries batch 1 undo actions on A's data", async () => {
    const userB = await createTestUser("bob");
    const listResult = await createListAction({ name: "Alice list" });
    if (!listResult.ok) throw new Error("list not created");
    const listId = listResult.data.id;
    const doneItem = await createItemAction({
      listId,
      title: "Alice done task",
      tag: "red",
    });
    const deletedItem = await createItemAction({
      listId,
      title: "Alice deleted task",
      tag: "green",
    });
    if (!doneItem.ok || !deletedItem.ok) throw new Error("items not created");

    expect(
      (await setItemDoneAction({ listId, itemId: doneItem.data.id, done: true })).ok,
    ).toBe(true);
    expect(
      (await restoreItemAction({ listId, itemId: deletedItem.data.id })).ok,
    ).toBe(false);
    const clearResult = await clearCompletedAction({ listId });
    expect(clearResult.ok).toBe(true);
    if (!clearResult.ok) throw new Error("clear failed");
    expect((await deleteListAction({ listId })).ok).toBe(true);

    mockedGetSessionUserId.mockResolvedValue(userB.id);

    const attempts = [
      await restoreListAction({ listId }),
      await restoreItemAction({ listId, itemId: deletedItem.data.id }),
      await restoreClearedAction({ listId, itemIds: clearResult.data.ids }),
      await clearCompletedAction({ listId }),
    ];
    for (const result of attempts) {
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toBe("Not found");
    }

    mockedGetSessionUserId.mockResolvedValue(userA.id);
    const restoredList = await restoreListAction({ listId });
    expect(restoredList.ok).toBe(true);
    const restoredCleared = await restoreClearedAction({
      listId,
      itemIds: clearResult.data.ids,
    });
    expect(restoredCleared.ok).toBe(true);

    const detail = await getListWithItems(userA.id, listId);
    expect(detail?.items.map((item) => item.title).sort()).toEqual([
      "Alice deleted task",
      "Alice done task",
    ]);
    expect(await getUserTheme(userA.id)).toBe("system");
  });
});
