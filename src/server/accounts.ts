import { headers } from "next/headers";
import { auth } from "@/server/auth";

/** Provider IDs linked to the signed-in user's account. */
export async function listLinkedProviderIds(): Promise<string[]> {
  const accounts = await auth.api.listUserAccounts({ headers: await headers() });
  return accounts.map((account) => account.providerId);
}
