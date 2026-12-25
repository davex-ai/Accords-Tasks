"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import VoiceButton from "@/components/VoiceButton";
import { createItemAction } from "@/server/actions/items";
import { isValidDateString } from "@/lib/dates";
import { localInputToIso } from "@/lib/reminders";
import { TAG_OPTIONS, type ItemTag } from "@/lib/tags";
import { itemTitleSchema, tagSchema } from "@/lib/validation";
import styles from "@/styles/ui.module.css";

export default function ItemComposer({ listId }: { listId: string }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [tag, setTag] = useState<ItemTag>("yellow");
  const [energy, setEnergy] = useState<"" | "low" | "medium" | "high">("");
  const [dueDate, setDueDate] = useState("");
  const [remindLocal, setRemindLocal] = useState("");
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
      const result = await createItemAction({
        listId,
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
      setTitle("");
      setTag("yellow");
      setEnergy("");
      setDueDate("");
      setRemindLocal("");
      router.refresh();
    } catch {
      setError("Couldn't save. Please try again.");
    } finally {
      setPending(false);
    }
  }

  function handleTranscript(text: string) {
    setTitle((previous) => (previous.trim() ? `${previous.trim()} ${text}` : text));
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`new-item-title-${listId}`}>
          Task
        </label>
        <input
          id={`new-item-title-${listId}`}
          name="title"
          type="text"
          className={styles.input}
          placeholder="What needs doing?"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          autoComplete="off"
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={
            fieldErrors.title ? `new-item-title-${listId}-error` : undefined
          }
        />
        {fieldErrors.title && (
          <p id={`new-item-title-${listId}-error`} className={styles.fieldError}>
            {fieldErrors.title}
          </p>
        )}
        <VoiceButton onTranscript={handleTranscript} />
      </div>

      <div className={styles.inlineForm}>
        <div className={`${styles.field} ${styles.fieldGrow}`}>
          <label className={styles.label} htmlFor={`new-item-tag-${listId}`}>
            Tag
          </label>
          <select
            id={`new-item-tag-${listId}`}
            name="tag"
            className={styles.select}
            value={tag}
            onChange={(event) => setTag(event.target.value as ItemTag)}
            aria-invalid={Boolean(fieldErrors.tag)}
            aria-describedby={
              fieldErrors.tag ? `new-item-tag-${listId}-error` : undefined
            }
          >
            {TAG_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label} ({option.value})
              </option>
            ))}
          </select>
          {fieldErrors.tag && (
            <p id={`new-item-tag-${listId}-error`} className={styles.fieldError}>
              {fieldErrors.tag}
            </p>
          )}
        </div>

        <div className={`${styles.field} ${styles.fieldGrow}`}>
          <label className={styles.label} htmlFor={`new-item-energy-${listId}`}>
            Energy (optional)
          </label>
          <select
            id={`new-item-energy-${listId}`}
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
          <label className={styles.label} htmlFor={`new-item-due-${listId}`}>
            Due date (optional)
          </label>
          <input
            id={`new-item-due-${listId}`}
            name="dueDate"
            type="date"
            className={styles.input}
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            aria-invalid={Boolean(fieldErrors.dueDate)}
            aria-describedby={
              fieldErrors.dueDate ? `new-item-due-${listId}-error` : undefined
            }
          />
          {fieldErrors.dueDate && (
            <p
              id={`new-item-due-${listId}-error`}
              className={styles.fieldError}
            >
              {fieldErrors.dueDate}
            </p>
          )}
        </div>

        <div className={`${styles.field} ${styles.fieldGrow}`}>
          <label className={styles.label} htmlFor={`new-item-remind-${listId}`}>
            Reminder (optional)
          </label>
          <input
            id={`new-item-remind-${listId}`}
            name="remindAt"
            type="datetime-local"
            className={styles.input}
            value={remindLocal}
            onChange={(event) => setRemindLocal(event.target.value)}
            aria-invalid={Boolean(fieldErrors.remindAt)}
            aria-describedby={
              fieldErrors.remindAt ? `new-item-remind-${listId}-error` : undefined
            }
          />
          {fieldErrors.remindAt && (
            <p
              id={`new-item-remind-${listId}-error`}
              className={styles.fieldError}
            >
              {fieldErrors.remindAt}
            </p>
          )}
        </div>
      </div>

      <div>
        <button type="submit" className={styles.button} disabled={pending}>
          {pending ? "Adding…" : "Add task"}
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
