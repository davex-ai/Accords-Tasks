"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { freshStartAction } from "@/server/actions/fresh-start";
import styles from "@/styles/ui.module.css";

export default function FreshStartButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      className={styles.buttonSecondary}
      disabled={pending}
      onClick={async () => {
        setPending(true);
        try {
          await freshStartAction();
          router.refresh();
        } finally {
          setPending(false);
        }
      }}
    >
      {pending ? "Starting…" : "Fresh start"}
    </button>
  );
}
