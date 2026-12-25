import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

vi.mock("@/server/session", () => ({
  getSessionUserId: vi.fn(),
}));

import { getSessionUserId } from "@/server/session";
import { createTestUser } from "./helpers";
import { db } from "@/server/db/client";
import { items, lists } from "@/server/db/schema";
import {
  createListAction,
  deleteListAction,
  renameListAction,
  restoreListAction,
} from "@/server/actions/lists";
import {
  clearCompletedAction,
  createItemAction,
  deleteItemAction,
  restoreClearedAction,
  restoreItemAction,
  setItemDoneAction,
  updateItemAction,
} from "@/server/actions/items";
import { setThemeAction } from "@/server/actions/settings";
import {
  completeFocusTaskAction,
  skipFocusTaskAction,
} from "@/server/actions/focus";
import {
  acknowledgeReminderAction,
  fetchDueRemindersAction,
} from "@/server/actions/reminders";

const mockedGetSessionUserId = vi.mocked(getSessionUserId);
const unknownId = "11111111-1111-4111-8111-111111111111";

const signedOutActions = [
  { name: "createListAction", call: () => createListAction({ name: "x" }) },
  {
    name: "renameListAction",
    call: () => renameListAction({ listId: unknownId, name: "x" }),
  },
  { name: "deleteListAction", call: () => deleteListAction({ listId: unknownId }) },
  {
    name: "restoreListAction",
    call: () => restoreListAction({ listId: unknownId }),
  },
  {
    name: "createItemAction",
    call: () =>
      createItemAction({ listId: unknownId, title: "x", tag: "yellow", remindAt: null }),
  },
  {
    name: "updateItemAction",
    call: () =>
      updateItemAction({
        listId: unknownId,
        itemId: unknownId,
        title: "x",
        tag: "yellow",
        remindAt: null,
      }),
  },
  {
    name: "deleteItemAction",
    call: () => deleteItemAction({ listId: unknownId, itemId: unknownId }),
  },
  {
    name: "restoreItemAction",
    call: () =>
      restoreItemAction({ listId: unknownId, itemId: unknownId }),
  },
  {
    name: "clearCompletedAction",
    call: () => clearCompletedAction({ listId: unknownId }),
  },
  {
    name: "restoreClearedAction",
    call: () =>
      restoreClearedAction({ listId: unknownId, itemIds: [unknownId] }),
  },
  {
    name: "setItemDoneAction",
    call: () =>
      setItemDoneAction({ listId: unknownId, itemId: unknownId, done: true }),
  },
  { name: "setThemeAction", call: () => setThemeAction({ theme: "dark" }) },
  {
    name: "completeFocusTaskAction",
    call: () =>
      completeFocusTaskAction({ listId: unknownId, itemId: unknownId }),
  },
  {
    name: "skipFocusTaskAction",
    call: () => skipFocusTaskAction({ listId: unknownId, itemId: unknownId }),
  },
  { name: "fetchDueRemindersAction", call: () => fetchDueRemindersAction() },
  {
    name: "acknowledgeReminderAction",
    call: () => acknowledgeReminderAction({ itemId: unknownId }),
  },
];

describe("server actions", () => {
  let userA: { id: string; email: string };

  beforeEach(async () => {
    mockedGetSessionUserId.mockReset();
    userA = await createTestUser("alice");
    mockedGetSessionUserId.mockResolvedValue(userA.id);
  });

  it.each(signedOutActions)("$name fails when signed out", async ({ call }) => {
    mockedGetSessionUserId.mockResolvedValue(null);
    const result = await call();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/sign in/i);
    }
  });

  it("rejects empty and too-long list input without saving", async () => {
    for (const name of ["", "   ", "a".repeat(81)]) {
      const result = await createListAction({ name });
      expect(result.ok).toBe(false);
    }
    expect(await db.select().from(lists)).toHaveLength(0);

    const ok = await createListAction({ name: "a".repeat(80) });
    expect(ok.ok).toBe(true);
  });

  it("rejects empty, too-long and invalid item input without saving", async () => {
    const listResult = await createListAction({ name: "Home" });
    if (!listResult.ok) throw new Error("list not created");
    const listId = listResult.data.id;

    for (const title of ["", "   ", "a".repeat(301)]) {
      const result = await createItemAction({
        listId,
        title,
        tag: "yellow",
        remindAt: null,
      });
      expect(result.ok).toBe(false);
    }
    expect(
      (await createItemAction({ listId, title: "Task", tag: "purple", remindAt: null })).ok,
    ).toBe(false);
    expect(
      (
        await createItemAction({
          listId,
          title: "Task",
          tag: "yellow",
          remindAt: "not-a-date",
        })
      ).ok,
    ).toBe(false);

    const missingList = await createItemAction({
      listId: unknownId,
      title: "Task",
      tag: "yellow",
      remindAt: null,
    });
    expect(missingList.ok).toBe(false);
    if (!missingList.ok) expect(missingList.error).toBe("Not found");

    expect(await db.select().from(items)).toHaveLength(0);

    const ok = await createItemAction({
      listId,
      title: "a".repeat(300),
      tag: "yellow",
      remindAt: null,
    });
    expect(ok.ok).toBe(true);
  });

  it("rejects invalid renames and item edits without changing stored data", async () => {
    const listResult = await createListAction({ name: "Original" });
    if (!listResult.ok) throw new Error("list not created");
    const listId = listResult.data.id;
    const itemResult = await createItemAction({
      listId,
      title: "Original task",
      tag: "yellow",
      remindAt: null,
    });
    if (!itemResult.ok) throw new Error("item not created");
    const itemId = itemResult.data.id;

    for (const name of ["", "   ", "a".repeat(81)]) {
      expect((await renameListAction({ listId, name })).ok).toBe(false);
    }
    const [listRow] = await db.select().from(lists).where(eq(lists.id, listId));
    expect(listRow.name).toBe("Original");

    for (const title of ["", "   ", "a".repeat(301)]) {
      expect(
        (
          await updateItemAction({
            listId,
            itemId,
            title,
            tag: "yellow",
            remindAt: null,
          })
        ).ok,
      ).toBe(false);
    }
    expect(
      (
        await updateItemAction({
          listId,
          itemId,
          title: "Changed",
          tag: "purple",
          remindAt: null,
        })
      ).ok,
    ).toBe(false);
    const [itemRow] = await db.select().from(items).where(eq(items.id, itemId));
    expect(itemRow.title).toBe("Original task");

    expect(
      (await deleteItemAction({ listId, itemId: "not-a-uuid" })).ok,
    ).toBe(false);
    expect(
      (await setItemDoneAction({ listId, itemId, done: "yes" as unknown as boolean })).ok,
    ).toBe(false);
  });

  it("returns Not found when another user calls actions on A's data", async () => {
    const userB = await createTestUser("bob");

    const listResult = await createListAction({ name: "Alice list" });
    if (!listResult.ok) throw new Error("list not created");
    const listId = listResult.data.id;
    const itemResult = await createItemAction({
      listId,
      title: "Alice task",
      tag: "red",
      remindAt: new Date(Date.now() - 60_000).toISOString(),
    });
    if (!itemResult.ok) throw new Error("item not created");
    const itemId = itemResult.data.id;

    mockedGetSessionUserId.mockResolvedValue(userB.id);

    const results = [
      await renameListAction({ listId, name: "Stolen" }),
      await deleteListAction({ listId }),
      await createItemAction({ listId, title: "Injected", tag: "green", remindAt: null }),
      await updateItemAction({ listId, itemId, title: "Stolen", tag: "green", remindAt: null }),
      await deleteItemAction({ listId, itemId }),
      await restoreItemAction({ listId, itemId }),
      await clearCompletedAction({ listId }),
      await restoreClearedAction({ listId, itemIds: [itemId] }),
      await restoreListAction({ listId }),
      await setItemDoneAction({ listId, itemId, done: true }),
      await completeFocusTaskAction({ listId, itemId }),
      await skipFocusTaskAction({ listId, itemId }),
      await acknowledgeReminderAction({ itemId }),
    ];

    for (const result of results) {
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toBe("Not found");
    }

    const reminders = await fetchDueRemindersAction();
    expect(reminders.ok).toBe(true);
    if (reminders.ok) expect(reminders.data).toEqual([]);

    const [listRow] = await db.select().from(lists).where(eq(lists.id, listId));
    const [itemRow] = await db.select().from(items).where(eq(items.id, itemId));
    expect(listRow.name).toBe("Alice list");
    expect(itemRow.title).toBe("Alice task");
    expect(itemRow.done).toBe(false);
    expect(itemRow.remindedAt).toBeNull();
    expect(itemRow.skippedAt).toBeNull();
  });

  it("completes a full list, item, focus and reminder flow", async () => {
    const listResult = await createListAction({ name: "Work" });
    if (!listResult.ok) throw new Error("list not created");
    const listId = listResult.data.id;

    const renamed = await renameListAction({ listId, name: "Work and life" });
    expect(renamed.ok).toBe(true);

    const due = await createItemAction({
      listId,
      title: "Call the dentist",
      tag: "red",
      remindAt: new Date(Date.now() - 60_000).toISOString(),
    });
    if (!due.ok) throw new Error("item not created");

    const edited = await updateItemAction({
      listId,
      itemId: due.data.id,
      title: "Call the dentist tomorrow",
      tag: "yellow",
      remindAt: due.data.remindAt,
    });
    expect(edited.ok).toBe(true);

    const dueReminders = await fetchDueRemindersAction();
    expect(dueReminders.ok).toBe(true);
    if (dueReminders.ok) {
      expect(dueReminders.data).toHaveLength(1);
      expect(dueReminders.data[0].title).toBe("Call the dentist tomorrow");
    }

    const acked = await acknowledgeReminderAction({ itemId: due.data.id });
    expect(acked.ok).toBe(true);

    const afterAck = await fetchDueRemindersAction();
    expect(afterAck.ok).toBe(true);
    if (afterAck.ok) expect(afterAck.data).toEqual([]);

    const skipped = await skipFocusTaskAction({ listId, itemId: due.data.id });
    expect(skipped.ok).toBe(true);

    const done = await completeFocusTaskAction({ listId, itemId: due.data.id });
    expect(done.ok).toBe(true);

    const afterDone = await fetchDueRemindersAction();
    expect(afterDone.ok).toBe(true);
    if (afterDone.ok) expect(afterDone.data).toEqual([]);

    const deleted = await deleteItemAction({ listId, itemId: due.data.id });
    expect(deleted.ok).toBe(true);

    const deletedList = await deleteListAction({ listId });
    expect(deletedList.ok).toBe(true);
  });
});
