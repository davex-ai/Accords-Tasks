"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useUndo } from "@/components/UndoProvider";
import {
  deleteListAction,
  renameListAction,
  restoreListAction,
} from "@/server/actions/lists";
import { listNameSchema } from "@/lib/validation";
import styles from "@/styles/ui.module.css";

export default function ListActions({
  listId,
  name,
}: {
  listId: string;
  name: string;
}) {
  const router = useRouter();
  const { showUndo } = useUndo();
  const [mode, setMode] = useState<"rename" | "delete" | null>(null);
  const [renameName, setRenameName] = useState(name);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"rename" | "delete" | null>(null);

  function openRename() {
    setRenameName(name);
    setFieldError(null);
    setError(null);
    setMode("rename");
  }

  function openDelete() {
    setFieldError(null);
    setError(null);
    setMode("delete");
  }

  function close() {
    setMode(null);
    setFieldError(null);
    setError(null);
  }

  async function performRename() {
    if (pending) return;
    setError(null);
    const parsed = listNameSchema.safeParse(renameName);
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Enter a valid list name.");
      return;
    }
    setFieldError(null);
    setPending("rename");
    try {
      const result = await renameListAction({ listId, name: parsed.data });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMode(null);
      router.refresh();
    } catch {
      setError("Couldn't save. Please try again.");
    } finally {
      setPending(null);
    }
  }

  async function performDelete() {
    if (pending) return;
    setError(null);
    setPending("delete");
    try {
      const result = await deleteListAction({ listId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMode(null);
      showUndo("List deleted", () => restoreListAction({ listId }));
      router.refresh();
    } catch {
      setError("Couldn't delete. Please try again.");
    } finally {
      setPending(null);
    }
  }

  function handleRenameSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void performRename();
  }

  if (mode === "rename") {
    return (
      <form className={styles.form} onSubmit={handleRenameSubmit} noValidate>
        <div className={styles.inlineForm}>
          <div className={`${styles.field} ${styles.fieldGrow}`}>
            <label className={styles.label} htmlFor={`rename-${listId}`}>
              List name
            </label>
            <input
              id={`rename-${listId}`}
              className={styles.input}
              value={renameName}
              onChange={(event) => setRenameName(event.target.value)}
              autoComplete="off"
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? `rename-${listId}-error` : undefined}
            />
            {fieldError && (
              <p id={`rename-${listId}-error`} className={styles.fieldError}>
                {fieldError}
              </p>
            )}
          </div>
          <button
            type="submit"
            className={`${styles.button} ${styles.buttonSmall}`}
            disabled={pending !== null}
          >
            {pending === "rename" ? "Saving…" : "Save name"}
          </button>
          <button
            type="button"
            className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
            onClick={close}
            disabled={pending !== null}
          >
            Cancel
          </button>
        </div>
        {error && (
          <div role="alert" className={styles.errorBanner}>
            <p>{error}</p>
            <button
              type="button"
              className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
              onClick={() => void performRename()}
              disabled={pending !== null}
            >
              Try again
            </button>
          </div>
        )}
      </form>
    );
  }

  if (mode === "delete") {
    return (
      <div className={styles.stackSmall}>
        <p className={styles.muted}>
          Delete “{name}” and all its tasks? You can undo this for 10 seconds.
        </p>
        <div className={styles.buttonRow}>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonSmall}`}
            onClick={() => void performDelete()}
            disabled={pending !== null}
          >
            {pending === "delete" ? "Deleting…" : "Yes, delete list"}
          </button>
          <button
            type="button"
            className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
            onClick={close}
            disabled={pending !== null}
          >
            Cancel
          </button>
        </div>
        {error && (
          <div role="alert" className={styles.errorBanner}>
            <p>{error}</p>
            <button
              type="button"
              className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
              onClick={() => void performDelete()}
              disabled={pending !== null}
            >
              Try again
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={styles.listActions}>
      <button
        type="button"
        className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
        onClick={openRename}
      >
        Rename
      </button>
      <button
        type="button"
        className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
        onClick={openDelete}
      >
        Delete
      </button>
    </div>
  );
}
