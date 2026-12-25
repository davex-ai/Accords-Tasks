import { and, asc, eq, isNotNull, isNull, lte } from "drizzle-orm";
import { db } from "@/server/db/client";
import {
  completions,
  items,
  lists,
  type ItemEnergy,
  type ItemRow,
  type ItemTag,
} from "@/server/db/schema";
import { isUuid } from "@/lib/ids";
import { todayLocalDate } from "@/lib/dates";
import { sortFocusTasks } from "@/lib/task-order";
import { getFirstOpenStep } from "@/server/data/steps";

export type ReminderItem = {
  id: string;
  listId: string;
  listName: string;
  title: string;
  tag: ItemTag;
  remindAt: Date;
  leaveAt: Date | null;
  travelMinutes: number | null;
};

export type FocusTask = {
  id: string;
  listId: string;
  listName: string;
  title: string;
  tag: ItemTag;
  energy: ItemEnergy | null;
  remindAt: Date | null;
  skippedAt: Date | null;
  createdAt: Date;
  firstStep: { id: string; title: string } | null;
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
    energy?: ItemEnergy | null;
    dueDate?: string | null;
    remindAt?: Date | null;
    remindedAt?: Date | null;
    leaveAt?: Date | null;
    travelMinutes?: number | null;
    guessMinutes?: number | null;
  },
): Promise<ItemRow | null> {
  if (!(await ownsList(userId, listId))) return null;

  const [row] = await db
    .insert(items)
    .values({
      listId,
      title: input.title,
      tag: input.tag ?? "yellow",
      energy: input.energy ?? null,
      dueDate: input.dueDate ?? null,
      remindAt: input.remindAt ?? null,
      leaveAt: input.leaveAt ?? null,
      travelMinutes: input.travelMinutes ?? null,
      guessMinutes: input.guessMinutes ?? null,
    })
    .returning();

  return row ?? null;
}

export async function updateItem(
  userId: string,
  listId: string,
  itemId: string,
  input: {
    title?: string;
    tag?: ItemTag;
    energy?: ItemEnergy | null;
    dueDate?: string | null;
    remindAt?: Date | null;
    remindedAt?: Date | null;
    leaveAt?: Date | null;
    travelMinutes?: number | null;
    guessMinutes?: number | null;
    resumeNote?: string | null;
    snoozedUntil?: Date | null;
    shelvedUntil?: string | null;
    todayDate?: string | null;
    spentSeconds?: number;
  },
): Promise<ItemRow | null> {
  const existing = await findOwnedItem(userId, itemId, listId);
  if (!existing) return null;

  const nextRemindAt =
    input.remindAt === undefined ? existing.item.remindAt : input.remindAt;
  const remindChanged =
    input.remindAt !== undefined && !datesEqual(existing.item.remindAt, input.remindAt);
  const nextRemindedAt = remindChanged
    ? null
    : input.remindedAt === undefined
      ? existing.item.remindedAt
      : input.remindedAt;
  const nextDueDate =
    input.dueDate === undefined ? existing.item.dueDate : input.dueDate;
  const nextEnergy =
    input.energy === undefined ? existing.item.energy : input.energy;
  const nextLeaveAt =
    input.leaveAt === undefined ? existing.item.leaveAt : input.leaveAt;
  const nextTravelMinutes =
    input.travelMinutes === undefined ? existing.item.travelMinutes : input.travelMinutes;
  const nextGuessMinutes =
    input.guessMinutes === undefined ? existing.item.guessMinutes : input.guessMinutes;
  const nextResumeNote =
    input.resumeNote === undefined ? existing.item.resumeNote : input.resumeNote;
  const nextSnoozedUntil =
    input.snoozedUntil === undefined ? existing.item.snoozedUntil : input.snoozedUntil;
  const nextShelvedUntil =
    input.shelvedUntil === undefined ? existing.item.shelvedUntil : input.shelvedUntil;
  const nextTodayDate =
    input.todayDate === undefined ? existing.item.todayDate : input.todayDate;
  const nextSpentSeconds =
    input.spentSeconds === undefined ? existing.item.spentSeconds : input.spentSeconds;

  const [row] = await db
    .update(items)
    .set({
      title: input.title ?? existing.item.title,
      tag: input.tag ?? existing.item.tag,
      energy: nextEnergy,
      dueDate: nextDueDate,
      remindAt: nextRemindAt,
      remindedAt: nextRemindedAt,
      leaveAt: nextLeaveAt,
      travelMinutes: nextTravelMinutes,
      guessMinutes: nextGuessMinutes,
      resumeNote: nextResumeNote,
      snoozedUntil: nextSnoozedUntil,
      shelvedUntil: nextShelvedUntil,
      todayDate: nextTodayDate,
      spentSeconds: nextSpentSeconds,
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
  const now = new Date();
  const today = todayLocalDate(now);
  const rows = await db
    .select({
      id: items.id,
      listId: items.listId,
      listName: lists.name,
      title: items.title,
      tag: items.tag,
      energy: items.energy,
      remindAt: items.remindAt,
      skippedAt: items.skippedAt,
      createdAt: items.createdAt,
      shelvedUntil: items.shelvedUntil,
      snoozedUntil: items.snoozedUntil,
      todayDate: items.todayDate,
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

  const filtered = rows.filter((row) => {
    if (row.shelvedUntil && row.shelvedUntil > today) return false;
    if (row.snoozedUntil && row.snoozedUntil > now) return false;
    return true;
  });

  // Three for today: when set, focus only those.
  const todayItems = filtered.filter((row) => row.todayDate === today);
  const base = todayItems.length > 0 ? todayItems : filtered;

  const mapped: FocusTask[] = [];
  for (const row of base) {
    const firstStep = await getFirstOpenStep(userId, row.id);
    mapped.push({
      id: row.id,
      listId: row.listId,
      listName: row.listName,
      title: row.title,
      tag: row.tag,
      energy: row.energy ?? null,
      remindAt: row.remindAt,
      skippedAt: row.skippedAt,
      createdAt: row.createdAt,
      firstStep: firstStep
        ? { id: firstStep.id, title: firstStep.title }
        : null,
    });
  }

  return sortFocusTasks(mapped);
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
  const today = todayLocalDate(now);
  const rows = await db
    .select({
      id: items.id,
      listId: items.listId,
      listName: lists.name,
      title: items.title,
      tag: items.tag,
      remindAt: items.remindAt,
      leaveAt: items.leaveAt,
      travelMinutes: items.travelMinutes,
      shelvedUntil: items.shelvedUntil,
      snoozedUntil: items.snoozedUntil,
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

  return rows
    .filter((row) => {
      if (row.shelvedUntil && row.shelvedUntil > today) return false;
      if (row.snoozedUntil && row.snoozedUntil > now) return false;
      return row.remindAt !== null;
    })
    .map((row) => ({
      id: row.id,
      listId: row.listId,
      listName: row.listName,
      title: row.title,
      tag: row.tag,
      remindAt: row.remindAt as Date,
      leaveAt: row.leaveAt,
      travelMinutes: row.travelMinutes,
    }));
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

export async function shelveItem(
  userId: string,
  listId: string,
  itemId: string,
  until: string,
): Promise<ItemRow | null> {
  return updateItem(userId, listId, itemId, { shelvedUntil: until });
}

export async function unshelveItem(
  userId: string,
  listId: string,
  itemId: string,
): Promise<ItemRow | null> {
  return updateItem(userId, listId, itemId, { shelvedUntil: null });
}

export async function getShelvedItems(userId: string): Promise<ItemRow[]> {
  const today = todayLocalDate();
  const rows = await db
    .select({ item: items })
    .from(items)
    .innerJoin(lists, eq(items.listId, lists.id))
    .where(
      and(
        eq(lists.userId, userId),
        isNull(lists.deletedAt),
        isNull(items.deletedAt),
        isNotNull(items.shelvedUntil),
        // currently shelved
      ),
    );
  return rows
    .map((row) => row.item)
    .filter((item) => (item.shelvedUntil ?? "") > today);
}

export async function setItemToday(
  userId: string,
  listId: string,
  itemId: string,
  date: string | null,
): Promise<ItemRow | null> {
  if (date) {
    const today = todayLocalDate();
    // Enforce max 3 per user per date.
    const existing = await db
      .select({ id: items.id })
      .from(items)
      .innerJoin(lists, eq(items.listId, lists.id))
      .where(
        and(
          eq(lists.userId, userId),
          isNull(lists.deletedAt),
          isNull(items.deletedAt),
          eq(items.todayDate, date),
        ),
      );
    if (existing.length >= 3 && date === today) {
      // allow if this item already counted
      const [self] = await db
        .select({ id: items.id })
        .from(items)
        .where(and(eq(items.id, itemId), eq(items.todayDate, date)))
        .limit(1);
      if (!self) return null;
    }
  }
  return updateItem(userId, listId, itemId, { todayDate: date });
}

export async function clearItemToday(
  userId: string,
  listId: string,
  itemId: string,
): Promise<ItemRow | null> {
  return updateItem(userId, listId, itemId, { todayDate: null });
}

export async function freshStart(
  userId: string,
  today: string = todayLocalDate(),
): Promise<{ id: string; listId: string; dueDate: string | null }[]> {
  const tomorrow = addDays(today, 1);
  const rows = await db
    .select({ item: items })
    .from(items)
    .innerJoin(lists, eq(items.listId, lists.id))
    .where(
      and(
        eq(lists.userId, userId),
        isNull(lists.deletedAt),
        isNull(items.deletedAt),
        isNotNull(items.dueDate),
      ),
    );
  const pastDue = rows
    .map((row) => row.item)
    .filter((item) => item.dueDate !== null && item.dueDate < today && !item.done);
  const result: { id: string; listId: string; dueDate: string | null }[] = [];
  for (const item of pastDue) {
    await db
      .update(items)
      .set({ shelvedUntil: tomorrow, dueDate: null })
      .where(eq(items.id, item.id));
    result.push({ id: item.id, listId: item.listId, dueDate: item.dueDate });
  }
  return result;
}

export async function restoreFreshStart(
  userId: string,
  itemsToRestore: { id: string; listId: string; dueDate: string | null }[],
): Promise<void> {
  for (const entry of itemsToRestore) {
    await db
      .update(items)
      .set({ shelvedUntil: null, dueDate: entry.dueDate })
      .where(eq(items.id, entry.id));
  }
}

export async function pickForMe(
  userId: string,
  energy: "low" | "medium" | "high" | null,
): Promise<FocusTask | null> {
  const tasks = await getFocusTasks(userId);
  const candidates = tasks.filter((task) => {
    if (energy === null) return true;
    return task.energy === null || task.energy === energy;
  });
  if (candidates.length === 0) return null;
  const index = Math.floor(Math.random() * candidates.length);
  return candidates[index];
}

export async function countCompletions(userId: string): Promise<number> {
  const rows = await db.select().from(completions).where(eq(completions.userId, userId));
  return rows.length;
}

export async function countCompletedToday(userId: string): Promise<number> {
  const today = todayLocalDate();
  const start = new Date(`${today}T00:00:00`);
  const end = new Date(`${today}T23:59:59.999`);
  const all = await db.select().from(completions).where(eq(completions.userId, userId));
  return all.filter((row) => {
    const completedAt = row.completedAt;
    return completedAt >= start && completedAt <= end;
  }).length;
}

export async function addSpentSeconds(
  userId: string,
  listId: string,
  itemId: string,
  seconds: number,
): Promise<ItemRow | null> {
  const existing = await findOwnedItem(userId, itemId, listId);
  if (!existing) return null;
  const next = (existing.item.spentSeconds ?? 0) + seconds;
  return updateItem(userId, listId, itemId, { spentSeconds: next });
}

export async function setResumeNote(
  userId: string,
  listId: string,
  itemId: string,
  note: string | null,
): Promise<ItemRow | null> {
  return updateItem(userId, listId, itemId, { resumeNote: note });
}

export async function setSnooze(
  userId: string,
  listId: string,
  itemId: string,
  until: Date,
): Promise<ItemRow | null> {
  return updateItem(userId, listId, itemId, {
    snoozedUntil: until,
    remindAt: until,
    remindedAt: null,
  });
}

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const next = new Date(y, m - 1, d + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
}
