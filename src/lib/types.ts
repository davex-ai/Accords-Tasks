import type { ItemTag } from "./tags";

export type ThemePreference = "system" | "light" | "dark";

export type ListDTO = {
  id: string;
  name: string;
  createdAt: string;
  openCount: number;
};

export type ItemEnergy = "low" | "medium" | "high";

export type ItemDTO = {
  id: string;
  listId: string;
  title: string;
  done: boolean;
  tag: ItemTag;
  energy: ItemEnergy | null;
  dueDate: string | null;
  remindAt: string | null;
  remindedAt: string | null;
  skippedAt: string | null;
  doneAt: string | null;
  createdAt: string;
  shelvedUntil: string | null;
  todayDate: string | null;
  guessMinutes: number | null;
  spentSeconds: number;
  resumeNote: string | null;
  leaveAt: string | null;
  travelMinutes: number | null;
  snoozedUntil: string | null;
};

export type FocusTaskDTO = {
  id: string;
  listId: string;
  listName: string;
  title: string;
  tag: ItemTag;
  energy: ItemEnergy | null;
  remindAt: string | null;
  skippedAt: string | null;
  createdAt: string;
  firstStep: { id: string; title: string } | null;
};

export type StepDTO = {
  id: string;
  itemId: string;
  title: string;
  done: boolean;
  position: number;
};

export type DueReminderDTO = {
  id: string;
  listId: string;
  listName: string;
  title: string;
  tag: ItemTag;
  remindAt: string;
};
