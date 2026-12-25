"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/auth-validation";
import styles from "@/styles/ui.module.css";

type Props = {
  mode: "signin" | "link";
  errorCallbackURL: string;
};

export default function GoogleButton({ mode, errorCallbackURL }: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const result =
        mode === "signin"
          ? await authClient.signIn.social({
              provider: "google",
              callbackURL: "/lists",
              newUserCallbackURL: "/lists",
              errorCallbackURL,
            })
          : await authClient.linkSocial({
              provider: "google",
              callbackURL: "/account",
              errorCallbackURL,
            });

      if (result.error) {
        setError(getAuthErrorMessage(result.error, "login"));
        setPending(false);
      }
    } catch {
      setError("Google sign-in did not work. Please try again.");
      setPending(false);
    }
  }

  return (
    <div className={styles.stackSmall}>
      <button
        type="button"
        className={`${styles.buttonSecondary} ${styles.fullWidth}`}
        onClick={handleClick}
        disabled={pending}
      >
        {pending
          ? "Opening Google…"
          : mode === "link"
            ? "Connect Google"
            : "Continue with Google"}
      </button>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
