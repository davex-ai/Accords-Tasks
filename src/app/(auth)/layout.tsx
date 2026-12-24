import Link from "next/link";
import styles from "@/styles/ui.module.css";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.authPage}>
      <div className={styles.authCard}>
        <div className={styles.stackSmall}>
          <Link href="/" className={styles.brand}>
            CalmDo
          </Link>
          <p className={styles.authSubtitle}>A calm place for your tasks.</p>
        </div>
        {children}
      </div>
    </div>
  );
}
