"use client";

import { useEffect, useRef, useState } from "react";
import { acknowledgeReminderAction } from "@/server/actions/reminders";
import { formatLocalDateTime } from "@/lib/reminders";
import type { DueReminderDTO } from "@/lib/types";
import { speakText } from "@/lib/voice";
import styles from "@/styles/ui.module.css";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function ReminderPopup({
  reminder,
  onDismiss,
}: {
  reminder: DueReminderDTO;
  onDismiss: () => void;
}) {
  const [acking, setAcking] = useState(true);
  const [ackError, setAckError] = useState<string | null>(null);
  const dismissRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    speakText(`Reminder: ${reminder.title}. From ${reminder.listName}.`);
    dismissRef.current?.focus();

    let cancelled = false;
    acknowledgeReminderAction({ itemId: reminder.id })
      .then((result) => {
        if (!cancelled && !result.ok) setAckError(result.error);
      })
      .catch(() => {
        if (!cancelled) setAckError("Couldn't save. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setAcking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reminder.id, reminder.title, reminder.listName]);

  // Trap focus inside the dialog and return focus when the dialog closes.
  useEffect(() => {
    const node = popupRef.current;
    const previous =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Tab" || !node) return;
      const focusable = Array.from(
        node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !node.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !node.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }

    node?.addEventListener("keydown", handleKeyDown);
    return () => {
      node?.removeEventListener("keydown", handleKeyDown);
      if (previous && previous.isConnected) previous.focus();
    };
  }, []);

  async function retryAck() {
    setAcking(true);
    setAckError(null);
    try {
      const result = await acknowledgeReminderAction({ itemId: reminder.id });
      if (!result.ok) {
        setAckError(result.error);
        return;
      }
    } catch {
      setAckError("Couldn't save. Please try again.");
    } finally {
      setAcking(false);
    }
  }

  return (
    <div className={styles.popupBackdrop} role="presentation">
      <div
        ref={popupRef}
        className={styles.popup}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="reminder-title"
        aria-describedby="reminder-body"
        onKeyDown={(event) => {
          if (event.key === "Escape") onDismiss();
        }}
      >
        <p id="reminder-title" className={styles.popupTitle}>
          Reminder
        </p>
        <p id="reminder-body" className={styles.popupTask}>
          {reminder.title}
        </p>
        <p className={styles.muted}>
          From {reminder.listName} · {formatLocalDateTime(reminder.remindAt)}
        </p>

        {ackError && (
          <div role="alert" className={styles.errorBanner}>
            <p>{ackError}</p>
            <button
              type="button"
              className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
              onClick={() => void retryAck()}
              disabled={acking}
            >
              Try again
            </button>
          </div>
        )}

        <div className={styles.popupActions}>
          <button
            ref={dismissRef}
            type="button"
            className={styles.button}
            onClick={onDismiss}
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
