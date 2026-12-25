"use client";

import { useSyncExternalStore } from "react";
import { formatLocalDate, isPastDue, todayLocalDate } from "@/lib/dates";
import styles from "@/styles/ui.module.css";

const emptySubscribe = () => () => {};

export default function DueLabel({
  dueDate,
  done,
}: {
  dueDate: string | null;
  done: boolean;
}) {
  const today = useSyncExternalStore(
    emptySubscribe,
    () => todayLocalDate(),
    () => null,
  );

  if (!dueDate) return null;
  const pastDue = today !== null && isPastDue(dueDate, !done, today);

  return (
    <span className={styles.dueWrap}>
      {pastDue && (
        <span className={styles.pastDue}>
          <svg
            className={styles.pastDueIcon}
            viewBox="0 0 20 20"
            width="18"
            height="18"
            aria-hidden="true"
            focusable="false"
          >
            <circle
              cx="10"
              cy="10"
              r="8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M10 5.5V10l3 2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          Past due
        </span>
      )}
      <span>Due {formatLocalDate(dueDate)}</span>
    </span>
  );
}
