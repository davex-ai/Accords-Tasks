"use client";

import { useSyncExternalStore } from "react";
import { formatLocalDateTime } from "@/lib/reminders";

const emptySubscribe = () => () => {};

export default function LocalTime({ date }: { date: string | Date }) {
  const iso = typeof date === "string" ? date : date.toISOString();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  return (
    <time dateTime={iso} suppressHydrationWarning>
      {isClient ? formatLocalDateTime(iso) : iso}
    </time>
  );
}
