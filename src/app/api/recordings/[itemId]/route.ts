import { NextResponse } from "next/server";
import { getSessionUserId } from "@/server/session";
import { getRecording } from "@/server/data/recordings";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ itemId: string }> },
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const { itemId } = await params;
  const recording = await getRecording(userId, itemId);
  if (!recording) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return new NextResponse(new Uint8Array(recording.audio), {
    status: 200,
    headers: {
      "Content-Type": recording.mimeType,
      "Cache-Control": "private, no-store",
    },
  });
}
