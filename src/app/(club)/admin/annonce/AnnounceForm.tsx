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

type Channel = "mail" | "notif" | "both";

const CHANNELS: { id: Channel; label: string; hint: string }[] = [
  { id: "mail", label: "Par mail", hint: "Sauf à ceux qui ont coupé « Les annonces du club »" },
  { id: "notif", label: "En notification", hint: "Sur l'accueil et le téléphone : quelques mots" },
  { id: "both", label: "Les deux", hint: "Le mail, et une notification avec son titre" },
];

const pill = (on: boolean) => `flex min-h-10 cursor-pointer items-center rounded-full px-4 text-sm font-semibold focus-within:ring-2 focus-within:ring-primary ${on ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`;

/**
 * An announcement: how it goes (mail, notification, both), to whom (everyone, or the members
 * ticked), a preview, a test to oneself first, then the real thing after one more question.
 */
export function AnnounceForm({ members, mailable }: { members: { id: string; name: string }[]; mailable: number }) {
  const [state, action, pending] = useActionState<AnnounceState, FormData>(announceAction, { status: "idle" });
  const [a, setA] = useState(RECOS);
  const [channel, setChannel] = useState<Channel>("mail");
  const [to, setTo] = useState<"all" | "some">("all");
  const [chosen, setChosen] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const set = (k: keyof typeof RECOS) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setA({ ...a, [k]: e.target.value });
  const mail = channel !== "notif";
  const count = to === "some" ? chosen.length : channel === "mail" ? mailable : members.length;
  const notifText = (channel === "notif" ? a.body : a.heading).replace(/\s+/g, " ").trim().slice(0, 240);

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-2">
      <form action={action} className="flex flex-col gap-5">
        <fieldset>
          <legend className="text-sm font-medium text-ink">Comment</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {CHANNELS.map((c) => (
              <label key={c.id} className={pill(channel === c.id)} title={c.hint}>
                <input type="radio" name="channel" value={c.id} checked={channel === c.id} onChange={() => setChannel(c.id)} className="sr-only" />
                {c.label}
              </label>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted">{CHANNELS.find((c) => c.id === channel)?.hint}</p>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-medium text-ink">À qui</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            <label className={pill(to === "all")}>
              <input type="radio" name="to" value="all" checked={to === "all"} onChange={() => setTo("all")} className="sr-only" />
              Tout le club
            </label>
            <label className={pill(to === "some")}>
              <input type="radio" name="to" value="some" checked={to === "some"} onChange={() => setTo("some")} className="sr-only" />
              Certains membres
            </label>
          </div>
          {to === "some" && (
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 rounded-xl border border-line p-3 sm:grid-cols-3">
              {members.map((m) => (
                <label key={m.id} className="flex min-h-9 items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    name="member"
                    value={m.id}
                    checked={chosen.includes(m.id)}
                    onChange={(e) => setChosen(e.target.checked ? [...chosen, m.id] : chosen.filter((id) => id !== m.id))}
                    className="h-4 w-4 accent-primary"
                  />
                  {m.name}
                </label>
              ))}
            </div>
          )}
        </fieldset>

        {mail && (
          <>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="subject">Objet du mail</Label>
              <Input id="subject" name="subject" required maxLength={150} value={a.subject} onChange={set("subject")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="heading">Titre dans le mail</Label>
              <Input id="heading" name="heading" required maxLength={150} value={a.heading} onChange={set("heading")} />
            </div>
          </>
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="body">{mail ? "Le texte" : "Le message"}</Label>
          <Textarea id="body" name="body" required maxLength={mail ? 4000 : 240} rows={mail ? 8 : 3} value={a.body} onChange={set("body")} />
          <p className="text-xs text-muted">{mail ? "Une ligne vide entre deux paragraphes." : `${a.body.length}/240 caractères.`}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="path">Lien vers la page (facultatif)</Label>
            <Input id="path" name="path" maxLength={200} placeholder="/recos" value={a.path} onChange={set("path")} />
          </div>
          {mail && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cta">Texte du bouton</Label>
              <Input id="cta" name="cta" maxLength={60} value={a.cta} onChange={set("cta")} />
            </div>
          )}
        </div>

        {state.status === "error" && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {state.message}
          </p>
        )}
        {state.status === "tested" && (
          <p className="text-sm text-primary">
            Essai envoyé à {state.channel === "notif" ? "toi, en notification" : state.email}. {state.channel === "notif" ? "Regarde ton accueil et ton téléphone." : "Regarde ta boîte mail."}
          </p>
        )}
        {state.status === "started" && (
          <p className="text-sm text-primary">
            Envoi lancé à {state.recipients} membre{state.recipients > 1 ? "s" : ""}.{state.channel !== "notif" ? " Il part un mail toutes les secondes ;" : ""} une notification sur l&apos;accueil te dira quand c&apos;est fini.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" name="mode" value="test" variant="ghost" disabled={pending}>
            {pending && !confirming ? "Envoi…" : "M'envoyer un essai"}
          </Button>
          {!confirming ? (
            <Button type="button" variant="accent" disabled={pending || count === 0 || state.status === "started"} onClick={() => setConfirming(true)}>
              Envoyer aux {count} membres
            </Button>
          ) : (
            <span role="group" aria-label="Confirmer l'envoi" className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">Envoyer à {count} membres ? On ne pourra pas le rattraper.</span>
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

      <div className="flex flex-col gap-4">
        <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Aperçu</p>
        {channel !== "mail" && (
          <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-3 text-sm">
            <span aria-hidden="true" className="text-lg">
              📣
            </span>
            <span className="min-w-0">
              <b className="block text-ink">LE CLHUB</b>
              <span className="text-ink/90">{notifText || "…"}</span>
            </span>
          </div>
        )}
        {mail && (
          <div>
            <p className="text-sm text-ink">
              <span className="text-muted">Objet :</span> {a.subject}
            </p>
            <div className="mt-2 overflow-hidden rounded-xl ring-1 ring-line">
              <AnnouncementEmail heading={a.heading} body={a.body} link={a.path ? a.path : null} cta={a.cta || null} settingsLink="#" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
