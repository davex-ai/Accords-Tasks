"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { Snail } from "@/components/Pip";
import styles from "@/styles/ui.module.css";

const UNDO_DURATION_MS = 10_000;

type UndoOffer = {
  message: string;
  action: () => Promise<ActionResult<unknown>>;
};

type UndoContextValue = {
  showUndo: (
    message: string,
    action: () => Promise<ActionResult<unknown>>,
  ) => void;
};

const UndoContext = createContext<UndoContextValue | null>(null);

export function useUndo(): UndoContextValue {
  const context = useContext(UndoContext);
  if (!context) {
    throw new Error("useUndo must be used inside UndoProvider");
  }
  return context;
}

export default function UndoProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [offer, setOffer] = useState<UndoOffer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const toastRef = useRef<HTMLDivElement>(null);

  const showUndo = useCallback(
    (message: string, action: () => Promise<ActionResult<unknown>>) => {
      setError(null);
      setPending(false);
      setOffer({ message, action });
    },
    [],
  );

  // Auto-dismiss after 10 seconds. Pause while focus is inside the toast so
  // keyboard users never lose the Undo button while it is focused.
  useEffect(() => {
    if (!offer || error) return;
    const node = toastRef.current;
    if (!node) return;

    let remaining = UNDO_DURATION_MS;
    let startedAt = Date.now();
    let timer: number | null = window.setTimeout(() => {
      timer = null;
      setOffer(null);
    }, remaining);

    function pause() {
      if (timer === null) return;
      window.clearTimeout(timer);
      timer = null;
      remaining = Math.max(1000, remaining - (Date.now() - startedAt));
    }

    function resume() {
      if (timer !== null) return;
      startedAt = Date.now();
      timer = window.setTimeout(() => {
        timer = null;
        setOffer(null);
      }, remaining);
    }

    function onFocusOut(event: FocusEvent) {
      const next = event.relatedTarget;
      if (next instanceof Node && node?.contains(next)) return;
      resume();
    }

    node.addEventListener("focusin", pause);
    node.addEventListener("focusout", onFocusOut);

    return () => {
      if (timer !== null) window.clearTimeout(timer);
      node.removeEventListener("focusin", pause);
      node.removeEventListener("focusout", onFocusOut);
    };
  }, [offer, error]);

  const dismiss = useCallback(() => {
    setOffer(null);
    setError(null);
    setPending(false);
  }, []);

  const runUndo = useCallback(async () => {
    if (!offer || pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await offer.action();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOffer(null);
      router.refresh();
    } catch {
      setError("Couldn't undo. Please try again.");
    } finally {
      setPending(false);
    }
  }, [offer, pending, router]);

  const contextValue = useMemo(() => ({ showUndo }), [showUndo]);

  return (
    <UndoContext.Provider value={contextValue}>
      {children}
      {offer && (
        <div
          ref={toastRef}
          className={styles.undoToast}
          role="status"
          aria-live="polite"
        >
          {error ? (
            <div role="alert" className={styles.undoError}>
              <p>{error}</p>
              <div className={styles.buttonRow}>
                <button
                  type="button"
                  className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
                  onClick={() => void runUndo()}
                  disabled={pending}
                >
                  Try again
                </button>
                <button
                  type="button"
                  className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
                  onClick={dismiss}
                  disabled={pending}
                >
                  Dismiss
                </button>
              </div>
            </div>
          ) : (
            <>
              {/done/i.test(offer.message) && (
                <span key={offer.message} className={styles.pipCarry}>
                  <span aria-hidden="true">🍃</span>
                  <Snail />
                </span>
              )}
              <p className={styles.undoMessage}>{offer.message}</p>
              <button
                type="button"
                className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
                onClick={() => void runUndo()}
                disabled={pending}
              >
                {pending ? "Undoing…" : "Undo"}
              </button>
            </>
          )}
        </div>
      )}
    </UndoContext.Provider>
  );
}
