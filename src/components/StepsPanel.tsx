"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createStepAction,
  deleteStepAction,
  listStepsAction,
  updateStepAction,
} from "@/server/actions/steps";
import type { StepDTO } from "@/lib/types";
import styles from "@/styles/ui.module.css";

export default function StepsPanel({
  listId,
  itemId,
}: {
  listId: string;
  itemId: string;
}) {
  const router = useRouter();
  const [steps, setSteps] = useState<StepDTO[]>([]);
  const [title, setTitle] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const result = await listStepsAction({ listId, itemId });
    if (result.ok) setSteps(result.data);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      const result = await listStepsAction({ listId, itemId });
      if (active && result.ok) setSteps(result.data);
    })();
    return () => {
      active = false;
    };
  }, [listId, itemId]);

  async function addStep(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await createStepAction({ listId, itemId, title: title.trim() });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setTitle("");
      await load();
      router.refresh();
    } catch {
      setError("Couldn't save. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function toggleStep(step: StepDTO) {
    const result = await updateStepAction({ stepId: step.id, done: !step.done });
    if (result.ok) {
      await load();
      router.refresh();
    }
  }

  async function removeStep(stepId: string) {
    const result = await deleteStepAction({ stepId });
    if (result.ok) {
      await load();
      router.refresh();
    }
  }

  return (
    <div className={styles.stackSmall}>
      <p className={styles.muted}>Tiny steps</p>
      {steps.length === 0 ? (
        <p className={styles.muted}>No steps yet.</p>
      ) : (
        <ul className={styles.itemList}>
          {steps.map((step) => (
            <li key={step.id} className={styles.itemRow}>
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={step.done}
                  onChange={() => void toggleStep(step)}
                />
              </label>
              <span className={step.done ? styles.itemDone : ""}>{step.title}</span>
              <button
                type="button"
                className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
                onClick={() => void removeStep(step.id)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className={styles.inlineForm} onSubmit={addStep}>
        <input
          className={styles.input}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Add a tiny step"
          aria-label="New step"
        />
        <button type="submit" className={styles.buttonSmall} disabled={pending}>
          {pending ? "Adding…" : "Add step"}
        </button>
      </form>
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
