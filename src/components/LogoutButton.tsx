"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import styles from "@/styles/ui.module.css";

export default function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogout() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const { error: signOutError } = await authClient.signOut();
      if (signOutError) {
        setError("Couldn't log out. Please try again.");
        return;
      }
      router.push("/login");
      router.refresh();
    } catch {
      setError("Couldn't log out. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <span className={styles.logoutWrap}>
      <button
        type="button"
        className={styles.navButton}
        onClick={handleLogout}
        disabled={pending}
      >
        {pending ? "Logging out…" : "Log out"}
      </button>
      {error && (
        <span role="alert" className={styles.error}>
          {error}
        </span>
      )}
    </span>
  );
}
