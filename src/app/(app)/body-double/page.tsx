import { redirect } from "next/navigation";
import { getSessionUserId } from "@/server/session";
import BodyDoubleClient from "@/components/BodyDoubleClient";
import styles from "@/styles/ui.module.css";

export default async function BodyDoublePage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  return (
    <section className={styles.stack}>
      <h1 className={styles.pageTitle}>Working with you</h1>
      <p className={styles.muted}>A quiet space. No one is watching.</p>
      <BodyDoubleClient />
    </section>
  );
}
