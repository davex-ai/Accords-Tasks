"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createListAction } from "@/server/actions/lists";
import { issuesToFieldErrors, listNameSchema } from "@/lib/validation";
import styles from "@/styles/ui.module.css";

export default function CreateListForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setError(null);
    const parsed = listNameSchema.safeParse(name);
    if (!parsed.success) {
      setFieldErrors(issuesToFieldErrors(parsed.error.issues));
      return;
    }
    setFieldErrors({});
    setPending(true);

    try {
      const result = await createListAction({ name: parsed.data });
      if (!result.ok) {
        setError(result.error);
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }
      setName("");
      router.refresh();
    } catch {
      setError("Couldn't save. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.inlineForm}>
        <div className={`${styles.field} ${styles.fieldGrow}`}>
          <label className={styles.label} htmlFor="new-list-name">
            New list name
          </label>
          <input
            id="new-list-name"
            name="listName"
            type="text"
            className={styles.input}
            placeholder="e.g. Today"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="off"
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "new-list-name-error" : undefined}
          />
          {fieldErrors.name && (
            <p id="new-list-name-error" className={styles.fieldError}>
              {fieldErrors.name}
            </p>
          )}
        </div>
        <button type="submit" className={styles.button} disabled={pending}>
          {pending ? "Creating…" : "Create list"}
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
