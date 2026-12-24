import { describe, expect, it } from "vitest";
import {
  compareFocusTasks,
  sortFocusTasks,
  type FocusCandidate,
} from "@/lib/task-order";

const base = new Date("2026-01-01T10:00:00.000Z");

function task(
  id: string,
  overrides: Partial<Omit<FocusCandidate, "id">> = {},
): FocusCandidate {
  return {
    id,
    tag: "yellow",
    remindAt: null,
    skippedAt: null,
    createdAt: base,
    ...overrides,
  };
}

describe("focus task ordering", () => {
  it("puts never-skipped tasks before skipped ones regardless of tag", () => {
    const skippedRed = task("skipped-red", {
      tag: "red",
      skippedAt: new Date("2026-01-02T00:00:00.000Z"),
    });
    const freshGreen = task("fresh-green", { tag: "green" });

    expect(compareFocusTasks(freshGreen, skippedRed)).toBeLessThan(0);
    expect(sortFocusTasks([skippedRed, freshGreen]).map((t) => t.id)).toEqual([
      "fresh-green",
      "skipped-red",
    ]);
  });

  it("sorts skipped tasks by oldest skip first", () => {
    const skippedLater = task("later", {
      tag: "red",
      skippedAt: new Date("2026-01-03T00:00:00.000Z"),
    });
    const skippedEarlier = task("earlier", {
      tag: "green",
      skippedAt: new Date("2026-01-02T00:00:00.000Z"),
    });

    expect(
      sortFocusTasks([skippedLater, skippedEarlier]).map((t) => t.id),
    ).toEqual(["earlier", "later"]);
  });

  it("orders tags red, then yellow, then green", () => {
    const green = task("green", { tag: "green" });
    const red = task("red", { tag: "red" });
    const yellow = task("yellow", { tag: "yellow" });

    expect(sortFocusTasks([green, yellow, red]).map((t) => t.id)).toEqual([
      "red",
      "yellow",
      "green",
    ]);
  });

  it("orders by earliest reminder, with no reminder after dated ones", () => {
    const none = task("none", { tag: "yellow" });
    const later = task("later", {
      tag: "yellow",
      remindAt: new Date("2026-01-01T12:00:00.000Z"),
    });
    const earlier = task("earlier", {
      tag: "yellow",
      remindAt: new Date("2026-01-01T09:00:00.000Z"),
    });

    expect(sortFocusTasks([none, later, earlier]).map((t) => t.id)).toEqual([
      "earlier",
      "later",
      "none",
    ]);
  });

  it("orders by oldest item last", () => {
    const newer = task("newer", { createdAt: new Date("2026-01-02T00:00:00.000Z") });
    const older = task("older", { createdAt: new Date("2026-01-01T00:00:00.000Z") });

    expect(sortFocusTasks([newer, older]).map((t) => t.id)).toEqual([
      "older",
      "newer",
    ]);
  });

  it("applies all rules in order and does not mutate the input", () => {
    const tasks: FocusCandidate[] = [
      task("A", {
        tag: "red",
        skippedAt: new Date("2026-01-03T10:00:00.000Z"),
      }),
      task("B", {
        tag: "green",
        remindAt: new Date("2026-01-01T09:00:00.000Z"),
        createdAt: new Date("2026-01-04T10:00:00.000Z"),
      }),
      task("C", {
        tag: "red",
        remindAt: new Date("2026-01-01T12:00:00.000Z"),
        createdAt: new Date("2026-01-02T10:00:00.000Z"),
      }),
      task("D", {
        tag: "red",
        remindAt: new Date("2026-01-01T11:00:00.000Z"),
        createdAt: new Date("2026-01-03T10:00:00.000Z"),
      }),
      task("E", {
        tag: "red",
        remindAt: null,
        createdAt: new Date("2026-01-01T10:00:00.000Z"),
      }),
      task("F", {
        tag: "yellow",
        remindAt: new Date("2026-01-01T05:00:00.000Z"),
      }),
      task("G", {
        tag: "red",
        remindAt: new Date("2026-01-01T08:00:00.000Z"),
        skippedAt: new Date("2026-01-02T10:00:00.000Z"),
      }),
    ];
    const originalOrder = tasks.map((t) => t.id);

    expect(sortFocusTasks(tasks).map((t) => t.id)).toEqual([
      "D",
      "C",
      "E",
      "F",
      "B",
      "G",
      "A",
    ]);
    expect(tasks.map((t) => t.id)).toEqual(originalOrder);
  });
});
