import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { items } from "@/server/db/schema";
import {
  createItem,
  getDueReminders,
  getFocusTasks,
  markReminded,
  setItemDone,
  skipFocusTask,
  updateItem,
} from "@/server/data/items";
import { createList } from "@/server/data/lists";
import { createTestUser } from "./helpers";

describe("reminders data rules", () => {
  it("returns due and missed reminders and excludes future, done and reminded items", async () => {
    const user = await createTestUser("reminders");
    const list = await createList(user.id, "Reminders");
    if (!list) throw new Error("list not created");
    const now = new Date("2026-06-01T12:00:00.000Z");

    const due = await createItem(user.id, list.id, {
      title: "Due",
      tag: "red",
      remindAt: new Date("2026-06-01T11:55:00.000Z"),
    });
    const missed = await createItem(user.id, list.id, {
      title: "Missed",
      tag: "yellow",
      remindAt: new Date("2026-05-31T09:00:00.000Z"),
    });
    const future = await createItem(user.id, list.id, {
      title: "Future",
      tag: "green",
      remindAt: new Date("2026-06-01T13:00:00.000Z"),
    });
    const done = await createItem(user.id, list.id, {
      title: "Done",
      tag: "yellow",
      remindAt: new Date("2026-06-01T11:00:00.000Z"),
    });
    if (!due || !missed || !future || !done) throw new Error("items not created");
    await setItemDone(user.id, list.id, done.id, true);

    const reminders = await getDueReminders(user.id, now);
    expect(reminders.map((r) => r.title)).toEqual(["Missed", "Due"]);

    expect(await markReminded(user.id, due.id, now)).toBe(true);
    expect(await markReminded(user.id, due.id, now)).toBe(true);
    const afterAck = await getDueReminders(user.id, now);
    expect(afterAck.map((r) => r.title)).toEqual(["Missed"]);

    // Unchanged remind_at keeps reminded_at; changing remind_at clears it.
    const unchanged = await updateItem(user.id, list.id, due.id, {
      title: "Due again",
      tag: "red",
      remindAt: new Date("2026-06-01T11:55:00.000Z"),
    });
    expect(unchanged?.remindedAt?.toISOString()).toBe(now.toISOString());

    const changed = await updateItem(user.id, list.id, due.id, {
      title: "Due again",
      tag: "red",
      remindAt: new Date("2026-06-01T11:56:00.000Z"),
    });
    expect(changed?.remindedAt).toBeNull();
    expect((await getDueReminders(user.id, now)).map((r) => r.title)).toEqual([
      "Missed",
      "Due again",
    ]);

    // Omitting remind_at preserves both remind_at and reminded_at.
    await markReminded(user.id, due.id, now);
    const titleOnly = await updateItem(user.id, list.id, due.id, {
      title: "Renamed",
      tag: "red",
    });
    expect(titleOnly?.remindAt?.toISOString()).toBe("2026-06-01T11:56:00.000Z");
    expect(titleOnly?.remindedAt?.toISOString()).toBe(now.toISOString());
  });
});

describe("focus ordering with the database", () => {
  it("orders open tasks across lists using the full rule", async () => {
    const user = await createTestUser("focus");
    const other = await createTestUser("other");
    const list1 = await createList(user.id, "One");
    const list2 = await createList(user.id, "Two");
    if (!list1 || !list2) throw new Error("lists not created");

    const make = async (
      listId: string,
      title: string,
      tag: "red" | "yellow" | "green",
      createdAt: string,
      remindAt: string | null,
      skippedAt: string | null,
    ) => {
      const item = await createItem(user.id, listId, {
        title,
        tag,
        remindAt: remindAt ? new Date(remindAt) : null,
      });
      if (!item) throw new Error("item not created");
      await db
        .update(items)
        .set({
          createdAt: new Date(createdAt),
          skippedAt: skippedAt ? new Date(skippedAt) : null,
        })
        .where(eq(items.id, item.id));
      return item;
    };

    await make(list1.id, "Green", "green", "2026-01-01T00:00:00.000Z", "2025-12-01T00:00:00.000Z", null);
    await make(list1.id, "Red no reminder", "red", "2026-01-01T00:00:00.000Z", null, null);
    await make(list2.id, "Red later reminder", "red", "2026-01-02T00:00:00.000Z", "2026-01-01T12:00:00.000Z", null);
    await make(list2.id, "Red early reminder", "red", "2026-01-03T00:00:00.000Z", "2026-01-01T11:00:00.000Z", null);
    await make(list1.id, "Skipped newer", "red", "2026-01-01T00:00:00.000Z", null, "2026-01-05T00:00:00.000Z");
    await make(list2.id, "Skipped older", "green", "2026-01-01T00:00:00.000Z", null, "2026-01-04T00:00:00.000Z");
    const done = await make(list1.id, "Done", "red", "2026-01-01T00:00:00.000Z", null, null);
    await setItemDone(user.id, list1.id, done.id, true);

    const otherList = await createList(other.id, "Other");
    if (!otherList) throw new Error("other list not created");
    await createItem(other.id, otherList.id, { title: "Someone else's", tag: "red" });

    const tasks = await getFocusTasks(user.id);
    expect(tasks.map((t) => t.title)).toEqual([
      "Red early reminder",
      "Red later reminder",
      "Red no reminder",
      "Green",
      "Skipped older",
      "Skipped newer",
    ]);

    // Skipping the current task moves it behind never-skipped tasks.
    await skipFocusTask(user.id, list2.id, tasks[0].id, new Date("2026-01-06T00:00:00.000Z"));
    const afterSkip = await getFocusTasks(user.id);
    expect(afterSkip.map((t) => t.title)).toEqual([
      "Red later reminder",
      "Red no reminder",
      "Green",
      "Skipped older",
      "Skipped newer",
      "Red early reminder",
    ]);
  });
});
