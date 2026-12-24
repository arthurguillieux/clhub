import type { ReactNode } from "react";
import Link from "next/link";
import { Container } from "@/core/ui/components/Container";
import { P } from "./palette";

/**
 * The Salon: a calm place of its own beside the arcade. Pastel whatever the club's theme, so every colour in it is
 * fixed here and the club's dark mode does not reach in.
 */
export function Room({ back, children, size = "md" }: { back: { href: string; label: string }; children: ReactNode; size?: "sm" | "md" | "lg" | "table" }) {
  return (
    <Container size={size}>
      <Link href={back.href} className="-mt-6 inline-block py-1 text-sm font-medium text-muted hover:text-ink sm:mt-0">
        ← {back.label}
      </Link>
      <div
        data-salon-room=""
        className="relative mt-1 overflow-hidden rounded-[2rem] border p-4 pb-6 sm:p-6"
        style={{ background: `linear-gradient(180deg, #f3ecd8 0%, ${P.cream} 34%, ${P.cream} 100%)`, borderColor: P.sage, color: P.ink, colorScheme: "light" }}
      >
        {children}
      </div>
    </Container>
  );
}
