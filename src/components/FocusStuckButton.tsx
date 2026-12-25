"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createStepAction } from "@/server/actions/steps";
import styles from "@/styles/ui.module.css";

export default function FocusStuckButton({
  listId,
  itemId,
}: {
  listId: string;
  itemId: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    const answer = window.prompt("What is one tiny first action?");
    if (!answer || !answer.trim()) return;
    setPending(true);
    try {
      await createStepAction({ listId, itemId, title: answer.trim() });
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      className={styles.buttonSecondary}
      onClick={() => void handleClick()}
      disabled={pending}
    >
      {pending ? "Adding…" : "I'm stuck"}
    </button>
  );
}
