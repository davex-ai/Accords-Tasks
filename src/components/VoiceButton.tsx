"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  getSpeechRecognition,
  type SpeechRecognitionLike,
} from "@/lib/voice";
import styles from "@/styles/ui.module.css";

const emptySubscribe = () => () => {};

export default function VoiceButton({
  onTranscript,
}: {
  onTranscript: (text: string) => void;
}) {
  const supported = useSyncExternalStore(
    emptySubscribe,
    () => getSpeechRecognition() !== null,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort?.();
    };
  }, []);

  function start() {
    const Recognition = getSpeechRecognition();
    if (!Recognition) return;

    setError(null);
    try {
      const recognition = new Recognition();
      recognition.lang = "en-NG";
      recognition.interimResults = false;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          transcript += event.results[i]?.[0]?.transcript ?? "";
        }
        const clean = transcript.trim();
        if (clean) onTranscript(clean);
      };

      recognition.onerror = (event) => {
        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
          setError("Microphone access was blocked. Allow it in your browser and try again.");
        } else if (event.error !== "aborted") {
          setError("Voice input didn't work. You can type the task instead.");
        }
        setListening(false);
      };

      recognition.onend = () => setListening(false);

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setError("Voice input didn't work. You can type the task instead.");
    }
  }

  function stop() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  if (!supported) return null;

  return (
    <div className={styles.voiceWrap}>
      <button
        type="button"
        className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
        onClick={listening ? stop : start}
        aria-pressed={listening}
      >
        {listening ? "Stop listening" : "Speak task"}
      </button>
      {error && (
        <p role="status" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
