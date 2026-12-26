"use client";

import Link from "next/link";
import { useRef } from "react";
import { Button } from "@/core/ui/components/Button";
import { clubNow } from "./clock";
import { Countdown, useMoment } from "./Countdown";

interface Props {
  /** The party I have joined; null: it is on, and I'm elsewhere in the village. */
  party: { zero: number; year: number } | null;
  tonight: { zero: number; year: number } | null;
  tv: boolean;
  qr?: string;
  here: string[];
  inAgora: boolean;
  sound: boolean;
  onJoin: () => void;
  onSound: (yes: boolean) => void;
  onThrow: () => void;
  onSay: () => void;
}

/** New Year's Eve over the village: the way in, the countdown, and what one can do meanwhile. */
export function Night({ party, tonight, tv, qr, here, inAgora, sound, onJoin, onSound, onThrow, onSay }: Props) {
  if (tv && !party) return <TvStart onStart={onJoin} />;
  if (!party) return tonight && <Invite zero={tonight.zero} onJoin={onJoin} />;
  return (
    <>
      <Clock {...party} tv={tv} qr={qr} here={here} />
      {tv ? (
        <Link href="/" className="vg-tv-out absolute right-3 bottom-3 rounded-full bg-[#0c0c14]/80 px-4 py-3 text-sm font-semibold text-white">
          Quitter l&apos;écran de la télé
        </Link>
      ) : (
        <div className="vg-ny-do">
          {inAgora ? (
            <>
              <Button onClick={onThrow} className="min-h-12 px-6 text-base shadow-xl">
                Lancer des confettis
              </Button>
              <button type="button" onClick={onSay} className="inline-flex min-h-12 items-center rounded-full bg-[#0c0c14]/80 px-4 text-sm font-semibold text-white">
                Dire quelque chose
              </button>
              <button type="button" onClick={() => onSound(!sound)} className="inline-flex min-h-12 items-center rounded-full bg-[#0c0c14]/80 px-4 text-sm font-semibold text-white">
                {sound ? "Couper le son" : "Mettre le son"}
              </button>
            </>
          ) : (
            <Button onClick={onJoin} className="min-h-12 px-6 text-base shadow-xl">
              Rejoindre l&apos;Agora
            </Button>
          )}
        </div>
      )}
    </>
  );
}

function Clock({ zero, year, ...more }: { zero: number; year: number; tv: boolean; qr?: string; here: string[] }) {
  return <Countdown moment={useMoment(zero, clubNow)} year={year} {...more} />;
}
function Invite({ zero, onJoin }: { zero: number; onJoin: () => void }) {
  const { text } = useMoment(zero, clubNow);
  return (
    <div className="vg-ny-do">
      <Button onClick={onJoin} className="min-h-12 px-6 text-base shadow-xl">
        {text ? `Minuit dans ${text} : rejoindre l'Agora` : "Danser dans l'Agora"}
      </Button>
    </div>
  );
}
/** Full screen and sound both want a click. */
function TvStart({ onStart }: { onStart: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const start = () => {
    const page = box.current?.closest("main");
    page?.requestFullscreen?.().catch(() => {}); // a phone that can't: the page fills the window already
    onStart();
  };
  return (
    <div ref={box} className="absolute inset-0 grid place-content-center justify-items-center gap-5 bg-[#0d1030]/80 p-6 text-center text-white">
      <h2 className="font-display text-4xl font-extrabold">L&apos;écran de la télé</h2>
      <p className="max-w-md">Le compte à rebours, la fête et la musique de minuit. Laisse-le allumé : l&apos;écran ne se mettra pas en veille.</p>
      <Button onClick={start} className="min-h-14 px-8 text-lg">
        Lancer en plein écran
      </Button>
      <Link href="/admin/village" className="min-h-11 content-center text-sm underline underline-offset-4">
        Revenir au CLHUB
      </Link>
    </div>
  );
}
