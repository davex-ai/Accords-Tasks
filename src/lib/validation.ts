import { z } from "zod";
import { TAG_VALUES } from "./tags";
import { isUuid } from "./ids";
import { isValidDateString } from "./dates";

export const listNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a list name.")
  .max(80, "List name must be 80 characters or fewer.");

export const itemTitleSchema = z
  .string()
  .trim()
  .min(1, "Enter a task.")
  .max(300, "Task must be 300 characters or fewer.");

export const tagSchema = z.enum(TAG_VALUES, {
  error: "Choose a valid tag: Urgent, Today or Later.",
});

export const energySchema = z
  .enum(["low", "medium", "high"])
  .nullable()
  .optional();

const idSchema = z
  .string()
  .refine(isUuid, "Not found");

const remindAtInputSchema = z.union([
  z.string().trim().min(1, "Enter a valid reminder time."),
  z.null(),
]);

export const remindAtSchema = remindAtInputSchema
  .optional()
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    return new Date(value);
  })
  .refine(
    (value) => value === undefined || value === null || !Number.isNaN(value.getTime()),
    "Enter a valid reminder time.",
  );

const dueDateInputSchema = z.union([
  z
    .string()
    .trim()
    .refine(isValidDateString, "Enter a valid due date."),
  z.null(),
]);

export const dueDateSchema = dueDateInputSchema.optional();

export const createListSchema = z.object({
  name: listNameSchema,
});

export const renameListSchema = z.object({
  listId: idSchema,
  name: listNameSchema,
});

export const deleteListSchema = z.object({
  listId: idSchema,
});

export const restoreListSchema = z.object({
  listId: idSchema,
});

export const createItemSchema = z.object({
  listId: idSchema,
  title: itemTitleSchema,
  tag: tagSchema.default("yellow"),
  energy: energySchema,
  dueDate: dueDateSchema,
  remindAt: remindAtSchema,
});

export const updateItemSchema = z.object({
  listId: idSchema,
  itemId: idSchema,
  title: itemTitleSchema,
  tag: tagSchema,
  energy: energySchema,
  dueDate: dueDateSchema,
  remindAt: remindAtSchema,
});

export const deleteItemSchema = z.object({
  listId: idSchema,
  itemId: idSchema,
});

export const restoreItemSchema = z.object({
  listId: idSchema,
  itemId: idSchema,
});

export const clearCompletedSchema = z.object({
  listId: idSchema,
});

export const restoreClearedSchema = z.object({
  listId: idSchema,
  itemIds: z.array(idSchema).min(1, "Not found").max(500, "Too many tasks to restore."),
});

export const setItemDoneSchema = z.object({
  listId: idSchema,
  itemId: idSchema,
  done: z.boolean(),
});

export const focusItemSchema = z.object({
  listId: idSchema,
  itemId: idSchema,
});

export const acknowledgeReminderSchema = z.object({
  itemId: idSchema,
});

export const themeSchema = z.enum(["system", "light", "dark"], {
  error: "Choose a valid theme.",
});

export const setThemeSchema = z.object({
  theme: themeSchema,
});

export function issuesToFieldErrors(
  issues: { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export const stepTitleSchema = z
  .string()
  .trim()
  .min(1, "Enter a step.")
  .max(300, "Step must be 300 characters or fewer.");

export const createStepSchema = z.object({
  listId: idSchema,
  itemId: idSchema,
  title: stepTitleSchema,
});

export const updateStepSchema = z.object({
  stepId: idSchema,
  title: stepTitleSchema.optional(),
  done: z.boolean().optional(),
});

export const deleteStepSchema = z.object({
  stepId: idSchema,
});

export const energyFilterSchema = z.enum(["low", "medium", "high"]).optional();
