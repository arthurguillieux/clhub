"use client";

import { useActionState, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Input, Label, Textarea } from "@/core/ui/components/Field";
import { AnnouncementEmail } from "@/core/mail/templates/AnnouncementEmail";
import { announceAction, type AnnounceState } from "./actions";

/** The Recos' presentation, ready to send or to rewrite. */
const RECOS = {
  subject: "Nouveau au CLHUB : Les recos 📚",
  heading: "Les recos sont arrivées",
  body:
    "Un film qui t'a marqué, une BD, un album, un podcast, un jeu ? Le CLHUB a maintenant sa bibliothèque de recos : 8 rayons, une recherche, et l'affiche ou la pochette qui se trouve toute seule.\n\n" +
    "Si un ami recommande la même chose que toi, vos recos se rejoignent. Mets aussi tes 3 préférés de chaque rayon dans ton top, et note ce qui te tente dans « Ma liste ».",
  path: "/recos",
  cta: "Ouvrir Les recos",
};

export function AnnounceForm({ recipients }: { recipients: number }) {
  const [state, action, pending] = useActionState<AnnounceState, FormData>(announceAction, { status: "idle" });
  const [a, setA] = useState(RECOS);
  const [confirming, setConfirming] = useState(false);
  const set = (k: keyof typeof RECOS) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setA({ ...a, [k]: e.target.value });

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-2">
      <form action={action} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="subject">Objet du mail</Label>
          <Input id="subject" name="subject" required maxLength={150} value={a.subject} onChange={set("subject")} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="heading">Titre dans le mail</Label>
          <Input id="heading" name="heading" required maxLength={150} value={a.heading} onChange={set("heading")} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="body">Le texte</Label>
          <Textarea id="body" name="body" required maxLength={4000} rows={8} value={a.body} onChange={set("body")} />
          <p className="text-xs text-muted">Une ligne vide entre deux paragraphes.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="path">Lien vers la page (facultatif)</Label>
            <Input id="path" name="path" maxLength={200} placeholder="/recos" value={a.path} onChange={set("path")} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cta">Texte du bouton</Label>
            <Input id="cta" name="cta" maxLength={60} value={a.cta} onChange={set("cta")} />
          </div>
        </div>

        {state.status === "error" && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {state.message}
          </p>
        )}
        {state.status === "tested" && <p className="text-sm text-primary">Essai envoyé à {state.email}. Regarde ta boîte mail.</p>}
        {state.status === "started" && (
          <p className="text-sm text-primary">
            Envoi lancé à {state.recipients} membre{state.recipients > 1 ? "s" : ""}. Il part un mail toutes les secondes ; une notification sur l&apos;accueil te dira quand c&apos;est fini, et s&apos;il y a eu des échecs.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" name="mode" value="test" variant="ghost" disabled={pending}>
            {pending && !confirming ? "Envoi…" : "M'envoyer un essai"}
          </Button>
          {!confirming ? (
            <Button type="button" variant="accent" disabled={pending || recipients === 0 || state.status === "started"} onClick={() => setConfirming(true)}>
              Envoyer aux {recipients} membres
            </Button>
          ) : (
            <span role="group" aria-label="Confirmer l'envoi" className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">Envoyer à {recipients} membres ? On ne pourra pas le rattraper.</span>
              <Button type="submit" name="mode" value="all" variant="accent" disabled={pending}>
                {pending ? "Envoi en cours…" : "Envoyer l'annonce"}
              </Button>
              <Button type="button" variant="ghost" autoFocus disabled={pending} onClick={() => setConfirming(false)}>
                Pas maintenant
              </Button>
            </span>
          )}
        </div>
      </form>

      <div>
        <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Aperçu</p>
        <p className="mt-2 text-sm text-ink">
          <span className="text-muted">Objet :</span> {a.subject}
        </p>
        <div className="mt-2 overflow-hidden rounded-xl ring-1 ring-line">
          <AnnouncementEmail heading={a.heading} body={a.body} link={a.path ? a.path : null} cta={a.cta || null} settingsLink="#" />
        </div>
      </div>
    </div>
  );
}
