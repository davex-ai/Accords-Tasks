import { z } from "zod";
import { TAG_VALUES } from "./tags";
import { isUuid } from "./ids";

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

export const createItemSchema = z.object({
  listId: idSchema,
  title: itemTitleSchema,
  tag: tagSchema.default("yellow"),
  remindAt: remindAtSchema,
});

export const updateItemSchema = z.object({
  listId: idSchema,
  itemId: idSchema,
  title: itemTitleSchema,
  tag: tagSchema,
  remindAt: remindAtSchema,
});

export const deleteItemSchema = z.object({
  listId: idSchema,
  itemId: idSchema,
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
