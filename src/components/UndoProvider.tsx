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
import styles from "@/styles/ui.module.css";

const UNDO_DURATION_MS = 10_000;

type UndoOffer = {
  id: number;
  message: string;
  action: () => Promise<ActionResult<unknown>>;
  error: string | null;
  pending: boolean;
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
  const [offers, setOffers] = useState<UndoOffer[]>([]);
  const nextId = useRef(1);
  const toastRef = useRef<HTMLDivElement>(null);
  const remainingRef = useRef<Map<number, number>>(new Map());
  const pausedRef = useRef(false);
  const lastTickRef = useRef(0);

  const showUndo = useCallback(
    (message: string, action: () => Promise<ActionResult<unknown>>) => {
      const id = nextId.current++;
      remainingRef.current.set(id, UNDO_DURATION_MS);
      setOffers((previous) => [
        ...previous,
        { id, message, action, error: null, pending: false },
      ]);
    },
    [],
  );

  useEffect(() => {
    const ids = new Set(offers.map((offer) => offer.id));
    for (const id of [...remainingRef.current.keys()]) {
      if (!ids.has(id)) remainingRef.current.delete(id);
    }
    for (const offer of offers) {
      if (!remainingRef.current.has(offer.id)) {
        remainingRef.current.set(offer.id, UNDO_DURATION_MS);
      }
    }
  }, [offers]);

  useEffect(() => {
    if (offers.length === 0) return;
    const node = toastRef.current;
    if (!node) return;

    lastTickRef.current = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const elapsed = now - lastTickRef.current;
      lastTickRef.current = now;

      if (!pausedRef.current) {
        const expired: number[] = [];
        for (const [id, remaining] of remainingRef.current) {
          const next = remaining - elapsed;
          if (next <= 0) {
            expired.push(id);
            remainingRef.current.delete(id);
          } else {
            remainingRef.current.set(id, next);
          }
        }
        if (expired.length > 0) {
          setOffers((previous) =>
            previous.filter(
              (offer) =>
                !expired.includes(offer.id) ||
                offer.pending ||
                offer.error !== null,
            ),
          );
        }
      }
    }, 200);

    function pause() {
      pausedRef.current = true;
    }
    function resume() {
      pausedRef.current = false;
      lastTickRef.current = Date.now();
    }
    function onFocusOut(event: FocusEvent) {
      const next = event.relatedTarget;
      if (next instanceof Node && node?.contains(next)) return;
      resume();
    }

    node.addEventListener("focusin", pause);
    node.addEventListener("focusout", onFocusOut);

    return () => {
      window.clearInterval(interval);
      node.removeEventListener("focusin", pause);
      node.removeEventListener("focusout", onFocusOut);
    };
  }, [offers.length]);

  const runUndo = useCallback(
    async (id: number) => {
      const offer = offers.find((item) => item.id === id);
      if (!offer || offer.pending) return;
      setOffers((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, pending: true, error: null } : item,
        ),
      );
      try {
        const result = await offer.action();
        if (!result.ok) {
          setOffers((previous) =>
            previous.map((item) =>
              item.id === id
                ? { ...item, pending: false, error: result.error }
                : item,
            ),
          );
          return;
        }
        remainingRef.current.delete(id);
        setOffers((previous) => previous.filter((item) => item.id !== id));
        router.refresh();
      } catch {
        setOffers((previous) =>
          previous.map((item) =>
            item.id === id
              ? { ...item, pending: false, error: "Couldn't undo. Please try again." }
              : item,
          ),
        );
      }
    },
    [offers, router],
  );

  const dismiss = useCallback((id: number) => {
    remainingRef.current.delete(id);
    setOffers((previous) => previous.filter((item) => item.id !== id));
  }, []);

  const contextValue = useMemo(() => ({ showUndo }), [showUndo]);

  return (
    <UndoContext.Provider value={contextValue}>
      {children}
      {offers.length > 0 && (
        <div
          ref={toastRef}
          className={styles.undoToast}
          role="status"
          aria-live="polite"
        >
          {offers.map((offer) => (
            <div key={offer.id} className={styles.undoRow}>
              {offer.error ? (
                <div role="alert" className={styles.undoError}>
                  <p>{offer.error}</p>
                  <div className={styles.buttonRow}>
                    <button
                      type="button"
                      className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
                      onClick={() => void runUndo(offer.id)}
                      disabled={offer.pending}
                    >
                      Try again
                    </button>
                    <button
                      type="button"
                      className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
                      onClick={() => dismiss(offer.id)}
                      disabled={offer.pending}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className={styles.undoMessage}>{offer.message}</p>
                  <button
                    type="button"
                    className={`${styles.buttonSecondary} ${styles.buttonSmall}`}
                    onClick={() => void runUndo(offer.id)}
                    disabled={offer.pending}
                  >
                    {offer.pending ? "Undoing…" : "Undo"}
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </UndoContext.Provider>
  );
}
