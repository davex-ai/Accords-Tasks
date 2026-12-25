import { redirect } from "next/navigation";
import { getSessionUserId } from "@/server/session";
import PickClient from "@/components/PickClient";
import styles from "@/styles/ui.module.css";

export default async function PickPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  return (
    <section className={styles.stack}>
      <h1 className={styles.pageTitle}>Pick for me</h1>
      <p className={styles.muted}>One calm choice.</p>
      <PickClient />
    </section>
  );
}
