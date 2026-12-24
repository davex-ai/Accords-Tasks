import styles from "@/styles/ui.module.css";

export default function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className={styles.card} role="status" aria-live="polite">
      <p className={styles.muted}>{label}</p>
    </div>
  );
}
