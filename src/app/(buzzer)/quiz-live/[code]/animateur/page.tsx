import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { buzzerQrSvg } from "@/core/qrcode";
import { getLiveRoom, viewOf } from "@/modules/quiz/liveRooms";
import { HostLive } from "./HostLive";

export const metadata: Metadata = { title: "Quiz en soirée (animateur)", robots: { index: false, follow: false } };

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-4 bg-ground p-6 text-center text-ink">
      <h1 className="font-display text-2xl font-extrabold">{title}</h1>
      <p className="max-w-md text-muted">{children}</p>
      <Link href="/jeux/quiz" className="glow-box-primary rounded-xl bg-primary px-5 py-3 font-bold text-primary-ink">
        Retour aux quiz
      </Link>
    </main>
  );
}

/** The screen you project (TV): QR code while players join, then questions, answers and standings. */
export default async function HostPage({ params }: { params: Promise<{ code: string }> }) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const { code } = await params;
  const room = getLiveRoom(code);
  if (!room) return <Message title="Partie introuvable">Cette partie est terminée, ou le site a été mis à jour depuis son lancement. Tu peux en lancer une nouvelle.</Message>;
  if (room.hostMemberId !== session.member.id && !(await isAdminModeActive())) return <Message title="Pas ta partie">Cette partie a été lancée par {room.hostName} : seul l&apos;animateur peut la piloter.</Message>;
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const joinUrl = `${appUrl}/quiz-live/${room.code}`;
  return <HostLive code={room.code} initialView={viewOf(room)} qrSvg={await buzzerQrSvg(joinUrl)} joinUrl={joinUrl} />;
}
