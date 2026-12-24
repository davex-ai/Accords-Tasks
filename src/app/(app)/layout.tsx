import Link from "next/link";
import { redirect } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import ReminderWatcher from "@/components/ReminderWatcher";
import { getSessionUserId } from "@/server/session";
import styles from "@/styles/ui.module.css";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/lists" className={styles.brand}>
          CalmDo
        </Link>
        <nav aria-label="Main" className={styles.nav}>
          <Link href="/lists" className={styles.navLink}>
            Lists
          </Link>
          <Link href="/focus" className={styles.navLink}>
            Focus
          </Link>
          <LogoutButton />
        </nav>
      </header>
      <main>{children}</main>
      <ReminderWatcher />
    </div>
  );
}
