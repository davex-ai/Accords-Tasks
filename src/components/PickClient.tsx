"use client";

import { useState } from "react";
import { pickForMeAction } from "@/server/actions/pick";
import type { FocusTaskDTO } from "@/lib/types";
import styles from "@/styles/ui.module.css";

export default function PickClient() {
  const [energy, setEnergy] = useState<"low" | "medium" | "high" | null>(null);
  const [task, setTask] = useState<FocusTaskDTO | null>(null);
  const [pending, setPending] = useState(false);

  async function pick() {
    setPending(true);
    try {
      const result = await pickForMeAction({ energy });
      if (result.ok) setTask(result.data);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.stackSmall}>
      <div className={styles.inlineForm}>
        <select
          className={styles.select}
          value={energy ?? ""}
          onChange={(event) =>
            setEnergy(
              (event.target.value || null) as "low" | "medium" | "high" | null,
            )
          }
        >
          <option value="">Any energy</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <button type="button" className={styles.button} onClick={() => void pick()} disabled={pending}>
          {pending ? "Picking…" : "Pick for me"}
        </button>
        <button type="button" className={styles.buttonSecondary} onClick={() => void pick()} disabled={pending}>
          Pick another
        </button>
      </div>
      {task && (
        <div className={styles.focusCard}>
          <p className={styles.focusTask}>{task.firstStep?.title ?? task.title}</p>
          <p className={styles.focusMeta}>From {task.listName}</p>
        </div>
      )}
    </div>
  );
}
