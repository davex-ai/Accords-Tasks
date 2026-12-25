"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setThemeAction } from "@/server/actions/settings";
import type { ThemePreference } from "@/lib/types";
import styles from "@/styles/ui.module.css";

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export default function ThemeSelect({ theme }: { theme: ThemePreference }) {
  const router = useRouter();
  const [value, setValue] = useState<ThemePreference>(theme);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleChange(next: ThemePreference) {
    if (pending) return;
    const previous = value;
    setValue(next);
    setError(null);
    document.documentElement.dataset.theme = next;
    setPending(true);
    try {
      const result = await setThemeAction({ theme: next });
      if (!result.ok) {
        setValue(previous);
        document.documentElement.dataset.theme = previous;
        setError(result.error);
        return;
      }
      router.refresh();
    } catch {
      setValue(previous);
      document.documentElement.dataset.theme = previous;
      setError("Couldn't save. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <span className={styles.themeWrap}>
      <label className={styles.themeLabel} htmlFor="theme-select">
        Theme
      </label>
      <select
        id="theme-select"
        className={styles.themeSelect}
        value={value}
        onChange={(event) => void handleChange(event.target.value as ThemePreference)}
        disabled={pending}
        aria-describedby={error ? "theme-error" : undefined}
      >
        {THEME_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <span id="theme-error" role="alert" className={styles.error}>
          {error}
        </span>
      )}
    </span>
  );
}
