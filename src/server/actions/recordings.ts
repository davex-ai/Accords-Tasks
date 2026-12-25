"use server";

import { getSessionUserId } from "@/server/session";
import { saveRecording, getRecording, deleteRecording } from "@/server/data/recordings";
import { actionError, type ActionResult } from "@/lib/action-result";
import { isUuid } from "@/lib/ids";

const ALLOWED_MIME = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "audio/mpeg",
]);
const MAX_BYTES = 500 * 1024;

export async function saveRecordingAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");

  const itemId = String(formData.get("itemId") ?? "");
  const mimeType = String(formData.get("mimeType") ?? "");
  const file = formData.get("audio");
  if (!isUuid(itemId)) return actionError("Not found");
  if (!ALLOWED_MIME.has(mimeType)) return actionError("Unsupported audio format.");
  if (!(file instanceof Blob)) return actionError("No audio provided.");

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.byteLength === 0) return actionError("No audio provided.");
  if (buffer.byteLength > MAX_BYTES) return actionError("Recording is too large.");

  try {
    const ok = await saveRecording(userId, itemId, mimeType, buffer);
    if (!ok) return actionError("Not found");
    return { ok: true, data: { id: itemId } };
  } catch {
    return actionError("Couldn't save. Please try again.");
  }
}

export async function deleteRecordingAction(input: {
  itemId: string;
}): Promise<ActionResult<{ id: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  if (!isUuid(input.itemId)) return actionError("Not found");
  try {
    const ok = await deleteRecording(userId, input.itemId);
    if (!ok) return actionError("Not found");
    return { ok: true, data: { id: input.itemId } };
  } catch {
    return actionError("Couldn't delete. Please try again.");
  }
}

export async function hasRecordingAction(input: {
  itemId: string;
}): Promise<ActionResult<{ mimeType: string }>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError("Please sign in to continue.");
  if (!isUuid(input.itemId)) return actionError("Not found");
  try {
    const recording = await getRecording(userId, input.itemId);
    if (!recording) return actionError("Not found");
    return { ok: true, data: { mimeType: recording.mimeType } };
  } catch {
    return actionError("Couldn't load. Please try again.");
  }
}
