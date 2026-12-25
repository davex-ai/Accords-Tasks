import { redirect } from "next/navigation";
import { getSessionUserId } from "@/server/session";
import { getShelvedItems } from "@/server/data/items";
import { toItemDTO } from "@/lib/serialize";
import ShelfClient from "@/components/ShelfClient";
import styles from "@/styles/ui.module.css";

export default async function ShelfPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const items = await getShelvedItems(userId);
  return (
    <section className={styles.stack}>
      <h1 className={styles.pageTitle}>Not now shelf</h1>
      <p className={styles.muted}>These will come back on their day.</p>
      <ShelfClient items={items.map(toItemDTO)} />
    </section>
  );
}
