import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { userSettings } from "@/server/db/schema";
import type { ThemePreference } from "@/lib/types";

const THEMES: readonly ThemePreference[] = ["system", "light", "dark"];

function asTheme(value: string | undefined): ThemePreference {
  return THEMES.includes(value as ThemePreference)
    ? (value as ThemePreference)
    : "system";
}

export async function getUserTheme(userId: string): Promise<ThemePreference> {
  const [row] = await db
    .select({ theme: userSettings.theme })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  return asTheme(row?.theme);
}

export async function setUserTheme(
  userId: string,
  theme: ThemePreference,
): Promise<ThemePreference> {
  await db
    .insert(userSettings)
    .values({ userId, theme })
    .onConflictDoUpdate({
      target: userSettings.userId,
      set: { theme },
    });

  return theme;
}
