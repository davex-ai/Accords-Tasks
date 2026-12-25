import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db/client";
import { items, lists, steps, type StepRow } from "@/server/db/schema";
import { isUuid } from "@/lib/ids";

async function ownsItem(userId: string, itemId: string): Promise<boolean> {
  if (!isUuid(itemId)) return false;
  const [row] = await db
    .select({ id: items.id })
    .from(items)
    .innerJoin(lists, eq(items.listId, lists.id))
    .where(
      and(
        eq(items.id, itemId),
        eq(lists.userId, userId),
        isNull(lists.deletedAt),
        isNull(items.deletedAt),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function getSteps(userId: string, itemId: string): Promise<StepRow[]> {
  if (!(await ownsItem(userId, itemId))) return [];
  return db
    .select()
    .from(steps)
    .where(eq(steps.itemId, itemId))
    .orderBy(asc(steps.position), asc(steps.id));
}

export async function getFirstOpenStep(
  userId: string,
  itemId: string,
): Promise<StepRow | null> {
  const all = await getSteps(userId, itemId);
  return all.find((step) => !step.done) ?? null;
}

export async function createStep(
  userId: string,
  itemId: string,
  title: string,
): Promise<StepRow | null> {
  if (!(await ownsItem(userId, itemId))) return null;
  const existing = await getSteps(userId, itemId);
  const position = existing.length;
  const [row] = await db
    .insert(steps)
    .values({ itemId, title, position })
    .returning();
  return row ?? null;
}

export async function updateStep(
  userId: string,
  stepId: string,
  input: { title?: string; done?: boolean },
): Promise<StepRow | null> {
  if (!isUuid(stepId)) return null;
  const [existing] = await db
    .select({ step: steps, itemId: steps.itemId })
    .from(steps)
    .where(eq(steps.id, stepId))
    .limit(1);
  if (!existing) return null;
  if (!(await ownsItem(userId, existing.itemId))) return null;

  const [row] = await db
    .update(steps)
    .set({
      title: input.title ?? existing.step.title,
      done: input.done ?? existing.step.done,
    })
    .where(eq(steps.id, stepId))
    .returning();
  return row ?? null;
}

export async function deleteStep(userId: string, stepId: string): Promise<boolean> {
  if (!isUuid(stepId)) return false;
  const [existing] = await db
    .select({ itemId: steps.itemId })
    .from(steps)
    .where(eq(steps.id, stepId))
    .limit(1);
  if (!existing) return false;
  if (!(await ownsItem(userId, existing.itemId))) return false;
  const [row] = await db
    .delete(steps)
    .where(eq(steps.id, stepId))
    .returning({ id: steps.id });
  return Boolean(row);
}

export async function reorderSteps(
  userId: string,
  itemId: string,
  stepIds: string[],
): Promise<boolean> {
  if (!(await ownsItem(userId, itemId))) return false;
  const valid = stepIds.filter(isUuid);
  await db.transaction(async (tx) => {
    for (let index = 0; index < valid.length; index += 1) {
      await tx
        .update(steps)
        .set({ position: index })
        .where(and(eq(steps.id, valid[index]), eq(steps.itemId, itemId)));
    }
  });
  return true;
}

