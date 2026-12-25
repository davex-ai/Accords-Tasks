"use client";

import { useEffect, useState } from "react";

export default function FiveMinuteTimer() {
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(300);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!running) return;
    const started = Date.now();
    const base = remaining;
    const id = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - started) / 1000);
      const next = base - elapsed;
      if (next <= 0) {
        setRemaining(0);
        setRunning(false);
        setDone(true);
        window.clearInterval(id);
      } else {
        setRemaining(next);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [running]);

  function start() {
    setRemaining(300);
    setDone(false);
    setRunning(true);
  }

  function stop() {
    setRunning(false);
    setDone(false);
    setRemaining(300);
  }

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  return (
    <div>
      <p>
        {minutes}:{String(seconds).padStart(2, "0")}
      </p>
      {!running && !done && (
        <button type="button" onClick={start}>
          Just 5 minutes
        </button>
      )}
      {running && (
        <button type="button" onClick={() => setRunning(false)}>
          Pause
        </button>
      )}
      {done && (
        <div>
          <p>Time&apos;s up. Stop here or keep going?</p>
          <button type="button" onClick={stop}>
            Stop here
          </button>
          <button type="button" onClick={start}>
            Keep going
          </button>
        </div>
      )}
    </div>
  );
}
