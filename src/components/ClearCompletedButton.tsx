"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUndo } from "@/components/UndoProvider";
import {
  clearCompletedAction,
  restoreClearedAction,
} from "@/server/actions/items";
import styles from "@/styles/ui.module.css";

export default function ClearCompletedButton({
  listId,
  doneCount,
}: {
  listId: string;
  doneCount: number;
}) {
  const router = useRouter();
  const { showUndo } = useUndo();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    if (pending) return;
    setError(null);
    setPending(true);
    try {
      const result = await clearCompletedAction({ listId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const ids = result.data.ids;
      if (ids.length === 0) {
        router.refresh();
        return;
      }
      showUndo(
        ids.length === 1
          ? "Cleared 1 completed task"
          : `Cleared ${ids.length} completed tasks`,
        () => restoreClearedAction({ listId, itemIds: ids }),
      );
      router.refresh();
    } catch {
      setError("Couldn't clear completed tasks. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.clearWrap}>
      <button
        type="button"
        className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
        onClick={() => void run()}
        disabled={pending}
      >
        {pending
          ? "Clearing…"
          : `Clear completed (${doneCount})`}
      </button>
      {error && (
        <div role="alert" className={styles.errorBanner}>
          <p>{error}</p>
          <button
            type="button"
            className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
            onClick={() => void run()}
            disabled={pending}
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
