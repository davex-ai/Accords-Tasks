import { redirect } from "next/navigation";
import { getSessionUserId } from "@/server/session";
import { getOrCreateChecklist } from "@/server/data/lists";
import { getListWithItems } from "@/server/data/lists";
import ChecklistClient from "@/components/ChecklistClient";
import styles from "@/styles/ui.module.css";

export default async function ChecklistPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const list = await getOrCreateChecklist(userId);
  if (!list) redirect("/lists");
  const data = await getListWithItems(userId, list.id);
  return (
    <section className={styles.stack}>
      <h1 className={styles.pageTitle}>Leaving home</h1>
      <p className={styles.muted}>Check before you go.</p>
      <ChecklistClient
        listId={list.id}
        items={(data?.items ?? []).map((item) => ({
          id: item.id,
          title: item.title,
          done: item.done,
        }))}
      />
    </section>
  );
}
