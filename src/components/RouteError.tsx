"use client";

import styles from "@/styles/ui.module.css";

export default function RouteError({ reset }: { reset: () => void }) {
  return (
    <div className={styles.card} role="alert">
      <div className={styles.stackSmall}>
        <h2 className={styles.sectionTitle}>Something went wrong</h2>
        <p className={styles.muted}>
          Your tasks are safe. Try loading this page again.
        </p>
        <div>
          <button type="button" className={styles.button} onClick={() => reset()}>
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}
