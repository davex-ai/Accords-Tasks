import type { ItemRow } from "@/server/db/schema";
import type { DueReminderDTO, FocusTaskDTO, ItemDTO, ItemEnergy, ListDTO } from "./types";
import type { ItemTag } from "./tags";

export function toListDTO(list: {
  id: string;
  name: string;
  createdAt: Date;
  openCount?: number;
}): ListDTO {
  return {
    id: list.id,
    name: list.name,
    createdAt: list.createdAt.toISOString(),
    openCount: list.openCount ?? 0,
  };
}

export function toItemDTO(item: ItemRow): ItemDTO {
  return {
    id: item.id,
    listId: item.listId,
    title: item.title,
    done: item.done,
    tag: item.tag,
    energy: (item.energy ?? null) as ItemDTO["energy"],
    dueDate: item.dueDate ?? null,
    remindAt: item.remindAt ? item.remindAt.toISOString() : null,
    remindedAt: item.remindedAt ? item.remindedAt.toISOString() : null,
    skippedAt: item.skippedAt ? item.skippedAt.toISOString() : null,
    doneAt: item.doneAt ? item.doneAt.toISOString() : null,
    createdAt: item.createdAt.toISOString(),
    shelvedUntil: item.shelvedUntil ?? null,
    todayDate: item.todayDate ?? null,
    guessMinutes: item.guessMinutes ?? null,
    spentSeconds: item.spentSeconds ?? 0,
    resumeNote: item.resumeNote ?? null,
    leaveAt: item.leaveAt ? item.leaveAt.toISOString() : null,
    travelMinutes: item.travelMinutes ?? null,
    snoozedUntil: item.snoozedUntil ? item.snoozedUntil.toISOString() : null,
  };
}

export function toFocusTaskDTO(task: {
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
}): FocusTaskDTO {
  return {
    id: task.id,
    listId: task.listId,
    listName: task.listName,
    title: task.title,
    tag: task.tag,
    energy: task.energy,
    remindAt: task.remindAt ? task.remindAt.toISOString() : null,
    skippedAt: task.skippedAt ? task.skippedAt.toISOString() : null,
    createdAt: task.createdAt.toISOString(),
    firstStep: task.firstStep,
  };
}

export function toDueReminderDTO(reminder: {
  id: string;
  listId: string;
  listName: string;
  title: string;
  tag: ItemTag;
  remindAt: Date;
}): DueReminderDTO {
  return {
    id: reminder.id,
    listId: reminder.listId,
    listName: reminder.listName,
    title: reminder.title,
    tag: reminder.tag,
    remindAt: reminder.remindAt.toISOString(),
  };
}
