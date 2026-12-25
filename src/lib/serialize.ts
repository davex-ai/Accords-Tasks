import type { ItemRow } from "@/server/db/schema";
import type { DueReminderDTO, FocusTaskDTO, ItemDTO, ListDTO } from "./types";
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
    dueDate: item.dueDate ?? null,
    remindAt: item.remindAt ? item.remindAt.toISOString() : null,
    remindedAt: item.remindedAt ? item.remindedAt.toISOString() : null,
    skippedAt: item.skippedAt ? item.skippedAt.toISOString() : null,
    createdAt: item.createdAt.toISOString(),
  };
}

export function toFocusTaskDTO(task: {
  id: string;
  listId: string;
  listName: string;
  title: string;
  tag: ItemTag;
  remindAt: Date | null;
  skippedAt: Date | null;
  createdAt: Date;
}): FocusTaskDTO {
  return {
    id: task.id,
    listId: task.listId,
    listName: task.listName,
    title: task.title,
    tag: task.tag,
    remindAt: task.remindAt ? task.remindAt.toISOString() : null,
    skippedAt: task.skippedAt ? task.skippedAt.toISOString() : null,
    createdAt: task.createdAt.toISOString(),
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
