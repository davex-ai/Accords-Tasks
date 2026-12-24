"use client";

import RouteError from "@/components/RouteError";

export default function FocusError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError reset={reset} />;
}
