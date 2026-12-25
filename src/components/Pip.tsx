"use client";

import { useState, useSyncExternalStore } from "react";
import styles from "@/styles/ui.module.css";

const LINES = [
  "Hello. Slow is a fine speed.",
  "One small thing is plenty.",
  "I brought a leaf. No reason.",
  "Rest counts too.",
];

const subscribe = () => () => {};
function readHidden() {
  try {
    return localStorage.getItem("calmdo.hidePip") === "1";
  } catch {
    return false;
  }
}

export function Snail() {
  return (
    <svg viewBox="0 0 120 80" width="84" height="56" aria-hidden="true">
      <path d="M8 70q4-12 26-12h50q4-24 14-30 14-4 14 12-2 30-26 32H14q-8 0-6-2z" fill="#9ccf9a" stroke="#2f4a3a" strokeWidth="3" />
      <circle cx="54" cy="40" r="28" fill="#c9a7eb" stroke="#2f4a3a" strokeWidth="3" />
      <path d="M54 40q8 0 7 8-3 10-14 5-10-8-3-19 10-12 24-3" fill="none" stroke="#2f4a3a" strokeWidth="3" strokeLinecap="round" />
      <path d="M99 30l-5-18M108 31l7-17" stroke="#2f4a3a" strokeWidth="3" strokeLinecap="round" />
      <circle cx="94" cy="11" r="4" fill="#2f4a3a" />
      <circle cx="115" cy="13" r="4" fill="#2f4a3a" />
      <path d="M97 46q5 5 10 0" fill="none" stroke="#2f4a3a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function Pip() {
  const stored = useSyncExternalStore(subscribe, readHidden, () => false);
  const [override, setOverride] = useState<boolean | null>(null);
  const [line, setLine] = useState(0);
  const hidden = override ?? stored;

  function toggle() {
    setOverride(!hidden);
    try {
      localStorage.setItem("calmdo.hidePip", hidden ? "0" : "1");
    } catch {}
  }

  return (
    <aside className={styles.pipCorner}>
      {!hidden && (
        <>
          <button type="button" className={styles.pipButton} aria-label="Say hello to Pip the snail" onClick={() => setLine((n) => (n + 1) % LINES.length)}>
            <Snail />
          </button>
          <p className={styles.pipBubble} role="status">{LINES[line]}</p>
        </>
      )}
      <button type="button" className={styles.pipToggle} onClick={toggle}>
        {hidden ? "Show Pip" : "Hide Pip"}
      </button>
    </aside>
  );
}
