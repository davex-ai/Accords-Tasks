"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import DueLabel from "@/components/DueLabel";
import ItemEditForm from "@/components/ItemEditForm";
import StepsPanel from "@/components/StepsPanel";
import RecordedReminderButton from "@/components/RecordedReminderButton";
import LocalTime from "@/components/LocalTime";
import TagLabel from "@/components/TagLabel";
import { useUndo } from "@/components/UndoProvider";
import {
  deleteItemAction,
  restoreItemAction,
  setItemDoneAction,
} from "@/server/actions/items";
import { shelveItemAction } from "@/server/actions/shelf";
import { setTodayAction, clearTodayAction } from "@/server/actions/today";
import type { ItemDTO } from "@/lib/types";
import styles from "@/styles/ui.module.css";

type FailedAction = { type: "toggle"; done: boolean } | { type: "delete" };

export default function ItemRow({
  listId,
  item,
}: {
  listId: string;
  item: ItemDTO;
}) {
  const router = useRouter();
  const { showUndo } = useUndo();
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [pending, setPending] = useState<"toggle" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failedAction, setFailedAction] = useState<FailedAction | null>(null);

  async function toggleDone(nextDone: boolean) {
    if (pending) return;
    setError(null);
    setFailedAction({ type: "toggle", done: nextDone });
    setPending("toggle");
    try {
      const result = await setItemDoneAction({
        listId,
        itemId: item.id,
        done: nextDone,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setFailedAction(null);
      if (nextDone) {
        showUndo("Task marked done", () =>
          setItemDoneAction({ listId, itemId: item.id, done: false }),
        );
      }
      router.refresh();
    } catch {
      setError("Couldn't save. Please try again.");
    } finally {
      setPending(null);
    }
  }

  async function confirmDelete() {
    if (pending) return;
    setError(null);
    setFailedAction({ type: "delete" });
    setPending("delete");
    try {
      const result = await deleteItemAction({ listId, itemId: item.id });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setFailedAction(null);
      setConfirmingDelete(false);
      showUndo("Task deleted", () =>
        restoreItemAction({ listId, itemId: item.id }),
      );
      router.refresh();
    } catch {
      setError("Couldn't delete. Please try again.");
    } finally {
      setPending(null);
    }
  }

  function retryFailed() {
    if (!failedAction) return;
    if (failedAction.type === "toggle") {
      void toggleDone(failedAction.done);
    } else {
      void confirmDelete();
    }
  }

  return (
    <li className={styles.itemRow}>
      <div className={styles.itemMain}>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            className={styles.checkbox}
            checked={item.done}
            onChange={(event) => void toggleDone(event.target.checked)}
            disabled={pending !== null}
            aria-label={
              item.done
                ? `Mark "${item.title}" as not done`
                : `Mark "${item.title}" as done`
            }
          />
        </label>
        <div className={styles.itemBody}>
          <p className={`${styles.itemTitle} ${item.done ? styles.itemDone : ""}`}>
            {item.title}
          </p>
          <div className={styles.itemMeta}>
            <TagLabel tag={item.tag} />
            <DueLabel dueDate={item.dueDate} done={item.done} />
            {item.remindAt && (
              <span>
                Reminder: <LocalTime date={item.remindAt} />
              </span>
            )}
            {item.leaveAt && (
              <span>
                Leave by: <LocalTime date={item.leaveAt} />
                {item.travelMinutes ? ` (travel ${item.travelMinutes} min)` : ""}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className={styles.itemActions}>
        <button
          type="button"
          className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
          onClick={() => {
            setEditing((value) => !value);
            setConfirmingDelete(false);
            setError(null);
            setFailedAction(null);
          }}
        >
          {editing ? "Close" : "Edit"}
        </button>
        <button
          type="button"
          className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
          onClick={async () => {
            const until = window.prompt("Shelve until (YYYY-MM-DD)?");
            if (!until) return;
            await shelveItemAction({ listId, itemId: item.id, until });
            router.refresh();
          }}
        >
          Shelve
        </button>
        <button
          type="button"
          className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
          onClick={async () => {
            if (item.todayDate) {
              await clearTodayAction({ listId, itemId: item.id });
            } else {
              await setTodayAction({
                listId,
                itemId: item.id,
                date: new Date().toISOString().slice(0, 10),
              });
            }
            router.refresh();
          }}
        >
          {item.todayDate ? "Unpin today" : "Today"}
        </button>
        <button
          type="button"
          className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
          onClick={() => {
            setConfirmingDelete((value) => !value);
            setEditing(false);
            setError(null);
            setFailedAction(null);
          }}
          aria-expanded={confirmingDelete}
        >
          Delete
        </button>
      </div>

      {editing && (
        <>
          <ItemEditForm
            listId={listId}
            item={item}
            onCancel={() => setEditing(false)}
            onSaved={() => setEditing(false)}
          />
          <StepsPanel listId={listId} itemId={item.id} />
          <RecordedReminderButton itemId={item.id} />
        </>
      )}

      {confirmingDelete && (
        <div className={styles.editForm}>
          <p className={styles.muted}>
            Delete “{item.title}”? You can undo this for 10 seconds.
          </p>
          <div className={styles.buttonRow}>
            <button
              type="button"
              className={`${styles.button} ${styles.buttonSmall}`}
              onClick={() => void confirmDelete()}
              disabled={pending !== null}
            >
              {pending === "delete" ? "Deleting…" : "Yes, delete task"}
            </button>
            <button
              type="button"
              className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
              onClick={() => {
                setConfirmingDelete(false);
                setError(null);
                setFailedAction(null);
              }}
              disabled={pending !== null}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && failedAction && (
        <div role="alert" className={`${styles.errorBanner} ${styles.fullWidth}`}>
          <p>{error}</p>
          <button
            type="button"
            className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
            onClick={retryFailed}
            disabled={pending !== null}
          >
            Try again
          </button>
        </div>
      )}
    </li>
  );
}
