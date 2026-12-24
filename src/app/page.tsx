import { redirect } from "next/navigation";
import { getSessionUserId } from "@/server/session";

export default async function HomePage() {
  const userId = await getSessionUserId();
  redirect(userId ? "/lists" : "/login");
}
