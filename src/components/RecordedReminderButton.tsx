"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteRecordingAction, hasRecordingAction, saveRecordingAction } from "@/server/actions/recordings";
import styles from "@/styles/ui.module.css";

export default function RecordedReminderButton({ itemId }: { itemId: string }) {
  const router = useRouter();
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [recording, setRecording] = useState(false);
  const [hasRecording, setHasRecording] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function check() {
    const result = await hasRecordingAction({ itemId });
    setHasRecording(result.ok);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      const result = await hasRecordingAction({ itemId });
      if (active) setHasRecording(result.ok);
    })();
    return () => {
      active = false;
    };
  }, [itemId]);

  async function start() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        const formData = new FormData();
        formData.append("itemId", itemId);
        formData.append("mimeType", recorder.mimeType || "audio/webm");
        formData.append("audio", blob);
        const result = await saveRecordingAction(formData);
        if (!result.ok) setError(result.error);
        stream.getTracks().forEach((track) => track.stop());
        await check();
        router.refresh();
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError("Microphone not available.");
    }
  }

  function stop() {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  async function remove() {
    await deleteRecordingAction({ itemId });
    await check();
    router.refresh();
  }

  return (
    <div className={styles.buttonRow}>
      {recording ? (
        <button type="button" className={styles.buttonSecondary} onClick={stop}>
          Stop recording
        </button>
      ) : (
        <button type="button" className={styles.buttonSecondary} onClick={() => void start()}>
          Record reminder
        </button>
      )}
      {hasRecording && (
        <>
          <audio controls src={`/api/recordings/${itemId}`} />
          <button type="button" className={styles.buttonSecondary} onClick={() => void remove()}>
            Delete recording
          </button>
        </>
      )}
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
