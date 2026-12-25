"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUndo } from "@/components/UndoProvider";
import {
  completeFocusTaskAction,
  skipFocusTaskAction,
} from "@/server/actions/focus";
import { setItemDoneAction } from "@/server/actions/items";
import styles from "@/styles/ui.module.css";

export default function FocusActions({
  listId,
  itemId,
}: {
  listId: string;
  itemId: string;
}) {
  const router = useRouter();
  const { showUndo } = useUndo();
  const [pending, setPending] = useState<"done" | "skip" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failedKind, setFailedKind] = useState<"done" | "skip" | null>(null);

  async function run(kind: "done" | "skip") {
    if (pending) return;
    setError(null);
    setFailedKind(kind);
    setPending(kind);
    try {
      const result =
        kind === "done"
          ? await completeFocusTaskAction({ listId, itemId })
          : await skipFocusTaskAction({ listId, itemId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setFailedKind(null);
      if (kind === "done") {
        showUndo("Task marked done", () =>
          setItemDoneAction({ listId, itemId, done: false }),
        );
      }
      router.refresh();
    } catch {
      setError("Couldn't save. Please try again.");
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <div className={styles.focusActions}>
        <button
          type="button"
          className={styles.button}
          onClick={() => void run("done")}
          disabled={pending !== null}
        >
          {pending === "done" ? "Saving…" : "Done"}
        </button>
        <button
          type="button"
          className={styles.buttonSecondary}
          onClick={() => void run("skip")}
          disabled={pending !== null}
        >
          {pending === "skip" ? "Skipping…" : "Skip for now"}
        </button>
      </div>

      {error && failedKind && (
        <div role="alert" className={`${styles.errorBanner} ${styles.fullWidth}`}>
          <p>{error}</p>
          <button
            type="button"
            className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
            onClick={() => void run(failedKind)}
            disabled={pending !== null}
          >
            Try again
          </button>
        </div>
      )}
    </>
  );
}
