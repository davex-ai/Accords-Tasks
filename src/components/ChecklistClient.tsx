"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setItemDoneAction } from "@/server/actions/items";
import { resetChecklistAction } from "@/server/actions/checklist";
import styles from "@/styles/ui.module.css";

type Item = { id: string; title: string; done: boolean };

export default function ChecklistClient({
  listId,
  items,
}: {
  listId: string;
  items: Item[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  async function toggle(item: Item) {
    setPending(item.id);
    try {
      await setItemDoneAction({ listId, itemId: item.id, done: !item.done });
      router.refresh();
    } finally {
      setPending(null);
    }
  }

  async function reset() {
    await resetChecklistAction();
    router.refresh();
  }

  return (
    <div className={styles.stackSmall}>
      <ul className={styles.itemList}>
        {items.map((item) => (
          <li key={item.id} className={styles.itemRow}>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={item.done}
                disabled={pending === item.id}
                onChange={() => void toggle(item)}
              />
            </label>
            <span className={item.done ? styles.itemDone : ""}>{item.title}</span>
          </li>
        ))}
      </ul>
      <button type="button" className={styles.buttonSecondary} onClick={() => void reset()}>
        Reset for next time
      </button>
    </div>
  );
}
