import Link from "next/link";
import styles from "@/styles/ui.module.css";

export default function NotFound() {
  return (
    <div className={styles.authPage}>
      <div className={styles.authCard} role="alert">
        <h1 className={styles.authTitle}>Not found</h1>
        <p className={styles.authSubtitle}>
          That list or task doesn&apos;t exist, or it isn&apos;t yours.
        </p>
        <Link href="/lists" className={styles.button}>
          Back to your lists
        </Link>
      </div>
    </div>
  );
}
