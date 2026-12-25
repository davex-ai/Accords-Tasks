"use server";

import { getSessionUserId } from "@/server/session";
import {
  createStep,
  deleteStep,
  getSteps,
  updateStep,
} from "@/server/data/steps";
import {
  createStepSchema,
  deleteStepSchema,
  updateStepSchema,
} from "@/lib/validation";
import { actionError, type ActionResult } from "@/lib/action-result";
import { revalidateListPaths } from "./revalidate";
import { validationFailure } from "./helpers";
import type { StepDTO } from "@/lib/types";

function toStepDTO(step: {
  id: string;
  itemId: string;
  title: string;
  done: boolean;
  position: number;
}): StepDTO {
  return {
    id: step.id,
    itemId: step.itemId,
    title: step.title,
    done: step.done,
    position: step.position,
  };
}

export async function listStepsAction(input: {
  listId: string;
  itemId: string;
}): Promise<ActionResult<StepDTO[]>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  if (!input?.listId || !input?.itemId) return actionError("Not found");
  try {
    const steps = await getSteps(userId, input.itemId);
    return { ok: true, data: steps.map(toStepDTO) };
  } catch {
    return actionError("Couldn't load steps. Please try again.");
  }
}

export async function createStepAction(input: {
  listId: string;
  itemId: string;
  title: string;
}): Promise<ActionResult<StepDTO>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = createStepSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const step = await createStep(userId, parsed.data.itemId, parsed.data.title);
    if (!step) return actionError("Not found");
    revalidateListPaths(parsed.data.listId);
    return { ok: true, data: toStepDTO(step) };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function updateStepAction(input: {
  stepId: string;
  title?: string;
  done?: boolean;
}): Promise<ActionResult<StepDTO>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = updateStepSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const step = await updateStep(userId, parsed.data.stepId, {
      title: parsed.data.title,
      done: parsed.data.done,
    });
    if (!step) return actionError("Not found");
    return { ok: true, data: toStepDTO(step) };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function deleteStepAction(input: {
  stepId: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const parsed = deleteStepSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const deleted = await deleteStep(userId, parsed.data.stepId);
    if (!deleted) return actionError("Not found");
    return { ok: true, data: { id: parsed.data.stepId } };
  } catch {
    return actionError("Couldn't delete. Please try again.");
  }
}
