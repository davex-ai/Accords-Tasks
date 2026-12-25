import {
  boolean,
  customType,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const itemTagEnum = pgEnum("item_tag", ["red", "yellow", "green"]);
export const itemEnergyEnum = pgEnum("item_energy", ["low", "medium", "high"]);
export const listKindEnum = pgEnum("list_kind", ["normal", "inbox", "checklist"]);

export const lists = pgTable(
  "lists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    kind: listKindEnum("kind").notNull().default("normal"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("lists_user_id_idx").on(table.userId)],
);

export const items = pgTable(
  "items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listId: uuid("list_id")
      .notNull()
      .references(() => lists.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 300 }).notNull(),
    done: boolean("done").notNull().default(false),
    doneAt: timestamp("done_at", { withTimezone: true }),
    tag: itemTagEnum("tag").notNull().default("yellow"),
    dueDate: date("due_date", { mode: "string" }),
    remindAt: timestamp("remind_at", { withTimezone: true }),
    remindedAt: timestamp("reminded_at", { withTimezone: true }),
    snoozedUntil: timestamp("snoozed_until", { withTimezone: true }),
    skippedAt: timestamp("skipped_at", { withTimezone: true }),
    leaveAt: timestamp("leave_at", { withTimezone: true }),
    travelMinutes: integer("travel_minutes"),
    shelvedUntil: date("shelved_until", { mode: "string" }),
    todayDate: date("today_date", { mode: "string" }),
    energy: itemEnergyEnum("energy"),
    guessMinutes: integer("guess_minutes"),
    spentSeconds: integer("spent_seconds").notNull().default(0),
    resumeNote: varchar("resume_note", { length: 200 }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("items_list_id_idx").on(table.listId)],
);

export const steps = pgTable(
  "steps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 300 }).notNull(),
    done: boolean("done").notNull().default(false),
    position: integer("position").notNull().default(0),
  },
  (table) => [index("steps_item_id_idx").on(table.itemId)],
);

export const completions = pgTable(
  "completions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    itemId: uuid("item_id").references(() => items.id, { onDelete: "set null" }),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("completions_user_id_idx").on(table.userId),
    index("completions_item_id_idx").on(table.itemId),
  ],
);

export const recordings = pgTable(
  "recordings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .unique()
      .references(() => items.id, { onDelete: "cascade" }),
    mimeType: varchar("mime_type", { length: 100 }).notNull(),
    audio: bytea("audio").notNull(),
  },
  (table) => [index("recordings_user_id_idx").on(table.userId)],
);

export const userSettings = pgTable("user_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  theme: varchar("theme", { length: 10 }).notNull().default("system"),
  showGarden: boolean("show_garden").notNull().default(true),
  showPip: boolean("show_pip").notNull().default(true),
});

export type StepRow = typeof steps.$inferSelect;
export type ListRow = typeof lists.$inferSelect;
export type ItemRow = typeof items.$inferSelect;
export type ItemTag = ItemRow["tag"];
export type ItemEnergy = NonNullable<ItemRow["energy"]>;
export type UserSettingsRow = typeof userSettings.$inferSelect;
