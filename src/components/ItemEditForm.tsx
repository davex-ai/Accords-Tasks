"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { updateItemAction } from "@/server/actions/items";
import { isValidDateString } from "@/lib/dates";
import { isoToLocalInput, localInputToIso } from "@/lib/reminders";
import { TAG_OPTIONS, type ItemTag } from "@/lib/tags";
import type { ItemDTO } from "@/lib/types";
import { itemTitleSchema, tagSchema } from "@/lib/validation";
import styles from "@/styles/ui.module.css";

export default function ItemEditForm({
  listId,
  item,
  onCancel,
  onSaved,
}: {
  listId: string;
  item: ItemDTO;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(item.title);
  const [tag, setTag] = useState<ItemTag>(item.tag);
  const [energy, setEnergy] = useState<"" | "low" | "medium" | "high">(
    (item.energy as "" | "low" | "medium" | "high") ?? "",
  );
  const [dueDate, setDueDate] = useState(item.dueDate ?? "");
  const [remindLocal, setRemindLocal] = useState(
    item.remindAt ? isoToLocalInput(item.remindAt) : "",
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setError(null);
    const parsedTitle = itemTitleSchema.safeParse(title);
    const parsedTag = tagSchema.safeParse(tag);
    let remindAt: string | null = null;
    let remindError: string | null = null;
    let dueError: string | null = null;

    const trimmedDue = dueDate.trim();
    if (trimmedDue && !isValidDateString(trimmedDue)) {
      dueError = "Enter a valid due date.";
    }

    if (remindLocal.trim()) {
      remindAt = localInputToIso(remindLocal);
      if (!remindAt) remindError = "Enter a valid reminder time.";
    }

    if (!parsedTitle.success || !parsedTag.success || remindError || dueError) {
      const errors: Record<string, string> = {};
      if (!parsedTitle.success) {
        errors.title =
          parsedTitle.error.issues[0]?.message ?? "Enter a task.";
      }
      if (!parsedTag.success) {
        errors.tag =
          parsedTag.error.issues[0]?.message ?? "Choose a valid tag.";
      }
      if (dueError) errors.dueDate = dueError;
      if (remindError) errors.remindAt = remindError;
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setPending(true);

    try {
      const result = await updateItemAction({
        listId,
        itemId: item.id,
        title: parsedTitle.data,
        tag: parsedTag.data,
        energy: energy || null,
        dueDate: trimmedDue || null,
        remindAt,
      });
      if (!result.ok) {
        setError(result.error);
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }
      onSaved();
      router.refresh();
    } catch {
      setError("Couldn't save. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className={styles.editForm} onSubmit={handleSubmit} noValidate>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`edit-title-${item.id}`}>
          Task
        </label>
        <input
          id={`edit-title-${item.id}`}
          name="title"
          type="text"
          className={styles.input}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          autoComplete="off"
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={
            fieldErrors.title ? `edit-title-${item.id}-error` : undefined
          }
        />
        {fieldErrors.title && (
          <p id={`edit-title-${item.id}-error`} className={styles.fieldError}>
            {fieldErrors.title}
          </p>
        )}
      </div>

      <div className={styles.inlineForm}>
        <div className={`${styles.field} ${styles.fieldGrow}`}>
          <label className={styles.label} htmlFor={`edit-tag-${item.id}`}>
            Tag
          </label>
          <select
            id={`edit-tag-${item.id}`}
            name="tag"
            className={styles.select}
            value={tag}
            onChange={(event) => setTag(event.target.value as ItemTag)}
            aria-invalid={Boolean(fieldErrors.tag)}
            aria-describedby={
              fieldErrors.tag ? `edit-tag-${item.id}-error` : undefined
            }
          >
            {TAG_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label} ({option.value})
              </option>
            ))}
          </select>
          {fieldErrors.tag && (
            <p id={`edit-tag-${item.id}-error`} className={styles.fieldError}>
              {fieldErrors.tag}
            </p>
          )}
        </div>

        <div className={`${styles.field} ${styles.fieldGrow}`}>
          <label className={styles.label} htmlFor={`edit-energy-${item.id}`}>
            Energy (optional)
          </label>
          <select
            id={`edit-energy-${item.id}`}
            className={styles.select}
            value={energy}
            onChange={(event) => setEnergy(event.target.value as "" | "low" | "medium" | "high")}
          >
            <option value="">Any</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>

        <div className={`${styles.field} ${styles.fieldGrow}`}>
          <label className={styles.label} htmlFor={`edit-due-${item.id}`}>
            Due date (optional)
          </label>
          <input
            id={`edit-due-${item.id}`}
            name="dueDate"
            type="date"
            className={styles.input}
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            aria-invalid={Boolean(fieldErrors.dueDate)}
            aria-describedby={
              fieldErrors.dueDate ? `edit-due-${item.id}-error` : undefined
            }
          />
          {fieldErrors.dueDate && (
            <p id={`edit-due-${item.id}-error`} className={styles.fieldError}>
              {fieldErrors.dueDate}
            </p>
          )}
        </div>

        <div className={`${styles.field} ${styles.fieldGrow}`}>
          <label className={styles.label} htmlFor={`edit-remind-${item.id}`}>
            Reminder (optional)
          </label>
          <input
            id={`edit-remind-${item.id}`}
            name="remindAt"
            type="datetime-local"
            className={styles.input}
            value={remindLocal}
            onChange={(event) => setRemindLocal(event.target.value)}
            aria-invalid={Boolean(fieldErrors.remindAt)}
            aria-describedby={
              fieldErrors.remindAt ? `edit-remind-${item.id}-error` : undefined
            }
          />
          {fieldErrors.remindAt && (
            <p id={`edit-remind-${item.id}-error`} className={styles.fieldError}>
              {fieldErrors.remindAt}
            </p>
          )}
        </div>
      </div>

      <div className={styles.buttonRow}>
        <button
          type="submit"
          className={`${styles.button} ${styles.buttonSmall}`}
          disabled={pending}
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        <button
          type="button"
          className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
          onClick={onCancel}
          disabled={pending}
        >
          Cancel
        </button>
      </div>

      {error && (
        <div role="alert" className={styles.errorBanner}>
          <p>{error}</p>
          <button
            type="submit"
            className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
            disabled={pending}
          >
            Try again
          </button>
        </div>
      )}
    </form>
  );
}
