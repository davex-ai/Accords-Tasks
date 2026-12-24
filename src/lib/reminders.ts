export function formatLocalDateTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

/** Converts a datetime-local input value (local wall time) to a UTC ISO string. */
export function localInputToIso(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

/** Converts an ISO timestamp to a value for a datetime-local input in local time. */
export function isoToLocalInput(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function isReminderDue(
  remindAt: string | Date,
  remindedAt: string | Date | null,
  now: Date = new Date(),
): boolean {
  if (remindedAt) return false;
  const due = typeof remindAt === "string" ? new Date(remindAt) : remindAt;
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() <= now.getTime();
}
