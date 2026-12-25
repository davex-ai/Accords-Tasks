"use client";

import { useState } from "react";

export default function BodyDoubleClient() {
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [note, setNote] = useState("");
  const [ended, setEnded] = useState(false);

  function start() {
    setSeconds(0);
    setEnded(false);
    setRunning(true);
    const id = window.setInterval(() => {
      setSeconds((value) => value + 1);
    }, 1000);
    (window as unknown as { __bd?: number }).__bd = id;
  }

  function stop() {
    setRunning(false);
    const id = (window as unknown as { __bd?: number }).__bd;
    if (id) window.clearInterval(id);
    setEnded(true);
  }

  const minutes = Math.floor(seconds / 60);

  return (
    <div>
      <p>{minutes} minutes</p>
      {!running && !ended && (
        <button type="button" onClick={start}>
          Start
        </button>
      )}
      {running && (
        <button type="button" onClick={stop}>
          End
        </button>
      )}
      {ended && (
        <div>
          <p>How did it go?</p>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="One line note"
          />
        </div>
      )}
    </div>
  );
}
