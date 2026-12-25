"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { brainDumpAction } from "@/server/actions/brain-dump";
import styles from "@/styles/ui.module.css";

export default function BrainDumpClient() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const result = await brainDumpAction({ text });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setText("");
      router.refresh();
      router.push(`/lists/${result.data.listId}`);
    } catch {
      setError("Couldn't save. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className={styles.stack} onSubmit={submit}>
      <textarea
        className={styles.input}
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={8}
        placeholder="One thought per line"
      />
      <button type="submit" className={styles.button} disabled={pending}>
        {pending ? "Saving…" : "Save to Inbox"}
      </button>
      {error && <p className={styles.error}>{error}</p>}
    </form>
  );
}
