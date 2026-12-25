import Link from "next/link";
import { redirect } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import ReminderWatcher from "@/components/ReminderWatcher";
import Pip from "@/components/Pip";
import ThemeSelect from "@/components/ThemeSelect";
import UndoProvider from "@/components/UndoProvider";
import { getSessionUserId } from "@/server/session";
import { getUserTheme } from "@/server/data/settings";
import styles from "@/styles/ui.module.css";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const theme = await getUserTheme(userId);

  return (
    <UndoProvider>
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
            <Link href="/pick" className={styles.navLink}>
              Pick
            </Link>
            <Link href="/shelf" className={styles.navLink}>
              Shelf
            </Link>
            <Link href="/brain-dump" className={styles.navLink}>
              Brain dump
            </Link>
            <Link href="/checklist" className={styles.navLink}>
              Checklist
            </Link>
            <Link href="/body-double" className={styles.navLink}>
              Body double
            </Link>
            <Link href="/account" className={styles.navLink}>
              Account
            </Link>
            <ThemeSelect theme={theme} />
            <LogoutButton />
          </nav>
        </header>
        <main>{children}</main>
        <Pip />
        <ReminderWatcher />
      </div>
    </UndoProvider>
  );
}
