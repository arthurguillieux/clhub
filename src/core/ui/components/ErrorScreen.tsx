"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Container } from "./Container";
import { Button, LinkButton } from "./Button";
import { MINE, isStaleDeployError } from "./UpdateBanner";

/**
 * What a member sees when a page breaks, instead of Next's bare English screen: what happened in
 * plain words, « Réessayer », and a direct way to tell the admins (the page is prefilled).
 */
export function ErrorScreen({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const pathname = usePathname();
  useEffect(() => {
    console.error(error);
  }, [error]);

  // A page left open across a new version breaks in ways that look like any other error (files of the old build that
  // the new server no longer matches). When the server runs another version than this page, say so instead of « Oups ».
  const [newer, setNewer] = useState(false);
  useEffect(() => {
    if (!MINE || process.env.NODE_ENV !== "production") return;
    let stop = false;
    fetch("/api/version", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ v?: string }>)
      .then(({ v }) => {
        if (!stop && v && v !== MINE) setNewer(true);
      })
      .catch(() => {});
    return () => {
      stop = true;
    };
  }, []);

  if (newer || isStaleDeployError(error)) {
    return (
      <Container size="sm">
        <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
          <p className="font-display text-5xl font-extrabold text-primary glow-text-primary">Du neuf !</p>
          <h1 className="font-display text-xl font-extrabold text-balance text-ink">Le CLHUB a été mis à jour pendant que cette page était ouverte.</h1>
          <p className="max-w-sm text-sm text-muted">Recharge la page, puis refais ce que tu faisais : rien n&apos;est parti.</p>
          <Button type="button" onClick={() => window.location.reload()}>
            Recharger la page
          </Button>
        </div>
      </Container>
    );
  }

  return (
    <Container size="sm">
      <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <p className="font-display text-6xl font-extrabold text-primary glow-text-primary">Oups</p>
        <h1 className="font-display text-xl font-extrabold text-balance text-ink">Cette page a eu un raté.</h1>
        <p className="max-w-sm text-sm text-muted">
          Rien n&apos;est perdu : ce que tu avais déjà enregistré est toujours là. Réessaie ; si ça recommence, dis-le aux admins.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={reset}>
            Réessayer
          </Button>
          <LinkButton href={`/signaler?page=${encodeURIComponent(pathname)}`} variant="ghost">
            Signaler un bug
          </LinkButton>
        </div>
        <Link href="/" className="py-2 text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
          Retour à l&apos;accueil
        </Link>
        {error.digest && <p className="font-mono text-xs text-muted">Référence : {error.digest}</p>}
      </div>
    </Container>
  );
}
