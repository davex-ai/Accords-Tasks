export const TAG_VALUES = ["red", "yellow", "green"] as const;

export type ItemTag = (typeof TAG_VALUES)[number];

export const TAG_META: Record<ItemTag, { label: string; color: ItemTag; description: string }> = {
  red: { label: "Urgent", color: "red", description: "Urgent" },
  yellow: { label: "Today", color: "yellow", description: "Today" },
  green: { label: "Later", color: "green", description: "Later" },
};

export const TAG_OPTIONS: { value: ItemTag; label: string }[] = [
  { value: "red", label: "Urgent" },
  { value: "yellow", label: "Today" },
  { value: "green", label: "Later" },
];
