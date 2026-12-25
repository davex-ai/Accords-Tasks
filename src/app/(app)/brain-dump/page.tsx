import { redirect } from "next/navigation";
import { getSessionUserId } from "@/server/session";
import BrainDumpClient from "@/components/BrainDumpClient";
import styles from "@/styles/ui.module.css";

export default async function BrainDumpPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  return (
    <section className={styles.stack}>
      <h1 className={styles.pageTitle}>Brain dump</h1>
      <p className={styles.muted}>Type many thoughts, one per line.</p>
      <BrainDumpClient />
    </section>
  );
}
