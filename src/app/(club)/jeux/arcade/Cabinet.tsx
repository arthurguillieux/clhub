import type { ReactNode } from "react";
import { Fit } from "./Fit";

/**
 * The arcade cabinet around a screen: a lit marquee, the bezel, scanlines, and a control panel
 * (joystick, two buttons, a coin slot) for the look. Keeps its dark colours whatever the site's theme.
 * `clear`: no scanlines at all, for a game with its own light (Shoot'Em Up !, the ward, the studio).
 * `wide`: room for the controls beside the screen on a computer, and fainter scanlines over a detailed picture.
 */
/** The two scores to beat, as written under the marquee. */
export interface CabinetRecords {
  mine: string | null;
  club: { score: string; holder: string } | null;
}

export function Cabinet({ title, color, wide, clear, records, children }: { title: string; color: string; wide?: boolean; clear?: boolean; records?: CabinetRecords; children: ReactNode }) {
  return (
    <div data-own-theme="" data-arcade-cabinet="" className={`mx-auto w-full max-w-[540px] font-[family-name:var(--arcade-font)] ${wide ? "md:max-w-[780px]" : ""}`}>
      <Fit>
      <div className="rounded-t-[2.2rem] rounded-b-2xl border-[5px] border-[#23233d] bg-gradient-to-b from-[#16162e] via-[#0d0d1c] to-[#08080f] p-2 sm:p-3 shadow-[0_0_40px_-8px_var(--neon),inset_0_0_0_2px_#06060c]" style={{ "--neon": color } as React.CSSProperties}>
        <div className="mx-auto mb-2 flex items-center justify-center rounded-xl border-2 border-[#2d2d52] bg-[#05050b] px-3 py-1 sm:mb-3 sm:px-4 sm:py-1.5 shadow-[inset_0_0_14px_#000]">
          <h1 className="text-2xl uppercase leading-none tracking-[0.1em] sm:text-4xl sm:tracking-[0.18em]" style={{ color, textShadow: `0 0 6px ${color}, 0 0 18px ${color}, 0 0 38px ${color}` }}>
            {title}
          </h1>
        </div>

        {records && (
          <dl aria-label="Les records" className="mb-2 flex items-baseline justify-between gap-3 whitespace-nowrap rounded-lg border-2 border-[#2d2d52] bg-[#05050b] px-3 text-lg uppercase leading-7 sm:text-xl">
            <div className="flex gap-1.5">
              <dt className="text-[#8a8aa8]">Toi</dt>
              <dd className="tabular-nums text-[#e8e8f4]">{records.mine ?? "—"}</dd>
            </div>
            <div className="flex min-w-0 gap-1.5">
              <dt className="text-[#ffcc29]">
                <span aria-hidden>♛ </span>Club
              </dt>
              <dd className="tabular-nums text-[#ffcc29]">{records.club?.score ?? "—"}</dd>
              {records.club && <dd className="min-w-0 truncate normal-case text-[#bdbdd6]">{records.club.holder}</dd>}
            </div>
          </dl>
        )}

        <div className="relative overflow-hidden rounded-[1.4rem] border-[6px] border-[#030307] bg-black shadow-[0_0_0_2px_#2d2d52,inset_0_0_30px_rgba(0,0,0,0.9)]">
          {children}
          {!clear && <div aria-hidden className={`pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.28)_0px,rgba(0,0,0,0.28)_1px,transparent_1px,transparent_3px)] ${wide ? "opacity-30" : ""}`} />}
          {!clear && <div aria-hidden className={`pointer-events-none absolute inset-0 rounded-[1.1rem] shadow-[inset_0_0_60px_rgba(0,0,0,0.75)] ${wide ? "opacity-40" : ""}`} />}
        </div>

        <div aria-hidden className="mt-3 flex items-center justify-between gap-4 max-md:hidden [@media(max-height:860px)]:hidden rounded-xl border-2 border-[#23233d] bg-gradient-to-b from-[#1a1a33] to-[#0c0c18] px-5 py-3">
          <div className="relative h-14 w-14 rounded-full bg-[#05050b] shadow-[inset_0_0_10px_#000]">
            <span className="absolute left-1/2 top-1/2 h-9 w-1.5 -translate-x-1/2 -translate-y-1/2 -rotate-12 rounded bg-[#8a8aa8]" />
            <span className="absolute left-1/2 top-[18%] h-6 w-6 -translate-x-1/2 -rotate-12 rounded-full" style={{ background: color, boxShadow: `0 0 12px ${color}` }} />
          </div>
          <span className="animate-pulse text-xl uppercase tracking-[0.3em] text-[#ffcc29]">Insert coin</span>
          <div className="flex gap-3">
            <span className="h-9 w-9 rounded-full border-2 border-[#5a1020] bg-[#ff4d5e] shadow-[0_0_10px_#ff4d5e]" />
            <span className="h-9 w-9 rounded-full border-2 border-[#0a3a55] bg-[#29e0ff] shadow-[0_0_10px_#29e0ff]" />
          </div>
        </div>
      </div>
      </Fit>
    </div>
  );
}
