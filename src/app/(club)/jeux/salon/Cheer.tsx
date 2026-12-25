"use client";

import { P, SERIF, WOOLS } from "./palette";

const TONES = {
  sky: { background: P.sky, borderColor: P.skyD },
  cream: { background: P.cream, borderColor: P.sage },
  butter: { background: P.butter, borderColor: P.butterD },
} as const;

/**
 * A win, the Salon's way: wool bobbles and leaves drift down over the page, and a card says well done.
 * Nothing to catch, nothing to score. Reduced motion keeps only the card. The keyframes `salon-pop` ride along for the caller's own use.
 */
export function Cheer({ title, text, emoji, actions }: { title: string; text: string; emoji: string; actions: { label: string; onClick: () => void; tone: keyof typeof TONES }[] }) {
  const calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bits = Array.from({ length: calm ? 0 : 46 }, (_, i) => {
    const w = WOOLS[i % WOOLS.length]!;
    const leaf = i % 3 === 0;
    return {
      key: i,
      left: (i * 37 + 11) % 100,
      size: 10 + ((i * 7) % 14),
      delay: ((i * 53) % 22) / 10,
      dur: 4.2 + ((i * 17) % 30) / 10,
      sway: ((i % 5) - 2) * 18,
      color: leaf ? (i % 2 ? P.sage : P.sageD) : w.body,
      ring: leaf ? "transparent" : w.deep,
      leaf,
    };
  });
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {bits.map((b) => (
        <span
          key={b.key}
          aria-hidden
          className="absolute block"
          style={{
            left: `${b.left}%`,
            top: "-24px",
            width: b.size,
            height: b.leaf ? b.size * 1.5 : b.size,
            background: b.color,
            border: b.leaf ? "none" : `2px solid ${b.ring}`,
            borderRadius: b.leaf ? "0 100% 0 100%" : "50%",
            opacity: 0.9,
            ["--sway" as string]: `${b.sway}px`,
            animation: `salon-fall ${b.dur}s ${b.delay}s linear both`,
          }}
        />
      ))}
      <div className="absolute inset-0 grid place-items-center p-4">
        <div role="dialog" aria-label="Bravo" className="pointer-events-auto w-full max-w-sm rounded-3xl border-2 p-6 text-center shadow-xl" style={{ background: P.paper, borderColor: P.sage, animation: calm ? undefined : "salon-pop .7s .25s ease-out both" }}>
          <p className="text-4xl" aria-hidden>
            {emoji}
          </p>
          <p className={`mt-2 text-2xl ${SERIF}`} style={{ color: P.sageInk }}>
            {title}
          </p>
          <p className="mt-1 text-sm" style={{ color: P.muted }}>
            {text}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {actions.map((a) => (
              <button key={a.label} type="button" className="min-h-11 rounded-full border-2 px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2" style={{ ...TONES[a.tone], color: P.ink, outlineColor: P.sageD }} onClick={a.onClick}>
                {a.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <style>{`@keyframes salon-fall{0%{transform:translate(0,-30px) rotate(0)}50%{transform:translate(var(--sway),55vh) rotate(180deg)}100%{transform:translate(calc(var(--sway)*-1),112vh) rotate(360deg)}}@keyframes salon-pop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1);opacity:1}}`}</style>
    </div>
  );
}
