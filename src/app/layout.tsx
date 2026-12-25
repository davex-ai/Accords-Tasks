import type { Metadata, Viewport } from "next";
import { getSessionUserId } from "@/server/session";
import { getUserTheme } from "@/server/data/settings";
import "./globals.css";

export const metadata: Metadata = {
  title: "CalmDo",
  description: "A calm, ADHD-friendly to-do list.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const userId = await getSessionUserId();
  let theme = "system";
  if (userId) {
    try {
      theme = await getUserTheme(userId);
    } catch {
      theme = "system";
    }
  }

  return (
    <html lang="en" data-theme={theme}>
      <body>{children}</body>
    </html>
  );
}
