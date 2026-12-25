import type { ItemTag } from "./tags";

export type ThemePreference = "system" | "light" | "dark";

export type ListDTO = {
  id: string;
  name: string;
  createdAt: string;
  openCount: number;
};

export type ItemDTO = {
  id: string;
  listId: string;
  title: string;
  done: boolean;
  tag: ItemTag;
  dueDate: string | null;
  remindAt: string | null;
  remindedAt: string | null;
  skippedAt: string | null;
  createdAt: string;
};

export type FocusTaskDTO = {
  id: string;
  listId: string;
  listName: string;
  title: string;
  tag: ItemTag;
  remindAt: string | null;
  skippedAt: string | null;
  createdAt: string;
};

export type DueReminderDTO = {
  id: string;
  listId: string;
  listName: string;
  title: string;
  tag: ItemTag;
  remindAt: string;
};
