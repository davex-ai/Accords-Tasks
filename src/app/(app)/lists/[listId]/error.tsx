"use client";

import RouteError from "@/components/RouteError";

export default function ListDetailError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError reset={reset} />;
}
