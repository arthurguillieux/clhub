"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useDecor } from "@/core/decor/DecorProvider";
import { Falling, Garland } from "@/core/decor/Ornaments";
import { Container } from "@/core/ui/components/Container";
import { DECOR_VARS, P } from "./palette";

const TOP = { noel: "#f1e3d1", halloween: "#f3dcc2" } as const;

/**
 * The Salon: a calm place of its own beside the arcade. Pastel whatever the club's theme, so every colour in it is
 * fixed here and the club's dark mode does not reach in. When the club wears a seasonal décor (core/decor), the Salon
 * has its own version of it, in its own soft colours; the button takes the décor off, here and everywhere, on this device.
 */
export function Room({ back, children, size = "md" }: { back: { href: string; label: string }; children: ReactNode; size?: "sm" | "md" | "lg" | "table" }) {
  const { decor, club, setOff } = useDecor();
  return (
    <Container size={size}>
      <div className="-mt-6 flex items-center justify-between gap-2 sm:mt-0">
        <Link href={back.href} className="inline-block py-1 text-sm font-medium text-muted hover:text-ink">
          ← {back.label}
        </Link>
        {club && (
          <button type="button" onClick={() => setOff(decor !== null)} className="min-h-10 rounded-full border border-line bg-surface px-3.5 text-sm font-semibold text-ink hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            {club.emoji} {decor ? "Retirer le décor" : "Remettre le décor"}
          </button>
        )}
      </div>
      <div
        data-salon-room=""
        data-decor={decor?.id}
        className="relative mt-1 overflow-hidden rounded-[2rem] border p-4 pb-6 sm:p-6"
        style={{
          background: `linear-gradient(180deg, ${decor ? TOP[decor.id] : "#f3ecd8"} 0%, ${P.cream} 34%, ${P.cream} 100%)`,
          borderColor: P.sage,
          color: P.ink,
          colorScheme: "only light",
          ...(decor ? DECOR_VARS[decor.id] : null),
        }}
      >
        {decor && (
          <>
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <Falling decor={decor} />
            </div>
            <Garland decor={decor} id="salon-gl" className="absolute inset-x-0 top-0 z-[2]" />
          </>
        )}
        <div className="relative">{children}</div>
      </div>
    </Container>
  );
}
