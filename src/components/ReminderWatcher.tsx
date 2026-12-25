"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReminderPopup from "@/components/ReminderPopup";
import { fetchDueRemindersAction } from "@/server/actions/reminders";
import type { DueReminderDTO } from "@/lib/types";

const POLL_MS = 5000;

export default function ReminderWatcher() {
  const [reminders, setReminders] = useState<DueReminderDTO[]>([]);
  const seenRef = useRef<Set<string>>(new Set());

  const reminderKey = (reminder: DueReminderDTO) =>
    `${reminder.id}|${reminder.remindAt}`;

  const refresh = useCallback(async () => {
    try {
      const result = await fetchDueRemindersAction();
      if (!result.ok) return;

      const fresh = result.data.filter(
        (reminder) => !seenRef.current.has(reminderKey(reminder)),
      );
      if (fresh.length === 0) return;

      fresh.forEach((reminder) => seenRef.current.add(reminderKey(reminder)));
      setReminders((previous) => {
        const byId = new Map(previous.map((reminder) => [reminder.id, reminder]));
        for (const reminder of fresh) {
          byId.set(reminder.id, reminder);
        }
        return [...byId.values()];
      });
    } catch {
      // The next poll tries again.
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => {
      void refresh();
    }, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const current = reminders[0];
  if (!current) return null;

  return (
    <ReminderPopup
      key={current.id}
      reminder={current}
      onDismiss={() => setReminders((previous) => previous.slice(1))}
    />
  );
}
