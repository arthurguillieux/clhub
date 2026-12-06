import type { Metadata, Viewport } from "next";
import { PlayerLive } from "./PlayerLive";

export const metadata: Metadata = { title: "Quiz en soirée", robots: { index: false, follow: false } };

export const viewport: Viewport = { themeColor: "#08080d", maximumScale: 1, userScalable: false };

/** Public on purpose — this is where the QR code lands, and the people scanning it need no CLHUB account. */
export default async function PlayerPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <PlayerLive code={code.toUpperCase()} />;
}
