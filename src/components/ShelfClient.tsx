"use client";

import { useRouter } from "next/navigation";
import { unshelveItemAction } from "@/server/actions/shelf";
import type { ItemDTO } from "@/lib/types";
import styles from "@/styles/ui.module.css";

export default function ShelfClient({ items }: { items: ItemDTO[] }) {
  const router = useRouter();

  async function restore(item: ItemDTO) {
    await unshelveItemAction({ listId: item.listId, itemId: item.id });
    router.refresh();
  }

  if (items.length === 0) {
    return <p className={styles.muted}>Nothing on the shelf.</p>;
  }

  return (
    <ul className={styles.itemList}>
      {items.map((item) => (
        <li key={item.id} className={styles.itemRow}>
          <span>{item.title}</span>
          <span className={styles.muted}>
            until {item.shelvedUntil}
          </span>
          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={() => void restore(item)}
          >
            Restore now
          </button>
        </li>
      ))}
    </ul>
  );
}
