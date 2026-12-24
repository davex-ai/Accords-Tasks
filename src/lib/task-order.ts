import type { ItemTag } from "./tags";

export type FocusCandidate = {
  id: string;
  tag: ItemTag;
  remindAt: Date | null;
  skippedAt: Date | null;
  createdAt: Date;
};

const TAG_PRIORITY: Record<ItemTag, number> = {
  red: 0,
  yellow: 1,
  green: 2,
};

export function compareFocusTasks(a: FocusCandidate, b: FocusCandidate): number {
  // Never-skipped first, then oldest skip.
  if (a.skippedAt === null && b.skippedAt !== null) return -1;
  if (a.skippedAt !== null && b.skippedAt === null) return 1;
  if (a.skippedAt !== null && b.skippedAt !== null) {
    const skipDiff = a.skippedAt.getTime() - b.skippedAt.getTime();
    if (skipDiff !== 0) return skipDiff;
  }

  // Red (Urgent), then yellow (Today), then green (Later).
  const tagDiff = TAG_PRIORITY[a.tag] - TAG_PRIORITY[b.tag];
  if (tagDiff !== 0) return tagDiff;

  // Earliest reminder first; tasks without a reminder come after those with one.
  if (a.remindAt === null && b.remindAt !== null) return 1;
  if (a.remindAt !== null && b.remindAt === null) return -1;
  if (a.remindAt !== null && b.remindAt !== null) {
    const remindDiff = a.remindAt.getTime() - b.remindAt.getTime();
    if (remindDiff !== 0) return remindDiff;
  }

  // Oldest item first.
  const createdDiff = a.createdAt.getTime() - b.createdAt.getTime();
  if (createdDiff !== 0) return createdDiff;

  return a.id.localeCompare(b.id);
}

export function sortFocusTasks<T extends FocusCandidate>(tasks: readonly T[]): T[] {
  return [...tasks].sort(compareFocusTasks);
}
