"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Input, Select, Textarea } from "@/core/ui/components/Field";
import type { EditionView } from "@/modules/nouvel-an/data";
import { NyeEmail } from "@/core/mail/templates/NyeEmail";
import { INVITE_LINES, defaultInviteText, defaultSubject, forGuest, invitation, ownLines, paragraphs, type Invitation as InviteMail, type InviteLine, type InviteLines } from "@/modules/nouvel-an/domain/invite";
import { TextButton, type Run } from "./kit";

type P = { view: EditionView; run: Run; pending: boolean };
type To = "all" | "coming" | "pending";

const field = "flex flex-col gap-1.5 text-sm text-muted";

/** The mail as it will arrive: the real template, filled with what is being typed. */
function Preview({ to, mail }: { to: string; mail: Omit<InviteMail, "look"> & Partial<Pick<InviteMail, "look">> }) {
  return (
    <figure className="flex flex-col gap-1.5">
      <figcaption className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Aperçu du mail, pour {to}</figcaption>
      <p className="text-sm text-ink">
        <span className="text-muted">Objet : </span>
        {mail.subject}
      </p>
      {/* A picture of the mail: its button leads nowhere here. */}
      <div inert className="overflow-hidden rounded-xl border border-line">
        <NyeEmail heading={mail.heading} lines={mail.lines} link="#" cta={mail.cta} look={mail.look} />
      </div>
    </figure>
  );
}

/** One line of the mail: touched, its words; or taken out (and put back as it was). */
function MailLine({ label, value, onChange, keep, children }: { label: string; value: string | null; onChange: (out: boolean) => void; keep?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const out = value === null;
  return (
    <div>
      <button type="button" aria-expanded={open} aria-label={`Changer : ${label}`} onClick={() => setOpen(!open)} className="fete-item">
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-muted">{label}</span>
          <span className={`block truncate text-sm font-semibold ${out ? "text-muted italic" : "text-ink"}`}>{out ? "retirée" : value}</span>
        </span>
        <span aria-hidden="true">{open ? "▾" : "✏️"}</span>
      </button>
      {open && (
        <div className="flex flex-col gap-2 px-3 pb-3">
          {!out && children}
          {!keep && (
            <div>
              <TextButton aria-label={`${out ? "Remettre" : "Retirer"} : ${label}`} onClick={() => onChange(!out)}>
                {out ? "Remettre cette ligne" : "Retirer cette ligne"}
              </TextButton>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** The invitation's mail: as it will arrive, then line by line, to change or take out. */
export function Invitation({ view, run, pending }: P) {
  const usualText = defaultInviteText(view);
  const usual = Object.fromEntries(INVITE_LINES.map((l) => [l.id, l.usual])) as Record<InviteLine, string>;
  const taken = INVITE_LINES.filter((l) => view.inviteLines[l.id] === "").map((l) => l.id);
  const [subject, setSubject] = useState(view.inviteSubject || defaultSubject(view.title));
  const [text, setText] = useState(view.inviteText || usualText);
  // The words stay while a line is out, to put it back as it was.
  const [words, setWords] = useState<Record<InviteLine, string>>(() => ({ ...usual, ...Object.fromEntries(Object.entries(view.inviteLines).filter(([, v]) => v)) }));
  const [out, setOut] = useState<InviteLine[]>(taken);
  const lines: InviteLines = ownLines({ ...words, text: undefined, ...Object.fromEntries(out.map((id) => [id, ""])) });
  const same = (a: InviteLines, b: InviteLines) => INVITE_LINES.every((l) => a[l.id] === b[l.id]);
  const changed = subject !== (view.inviteSubject || defaultSubject(view.title)) || text !== (view.inviteText || usualText) || !same(lines, view.inviteLines);
  const own = !!view.inviteText || !!view.inviteSubject || Object.keys(view.inviteLines).length > 0;
  const mine = view.guests.find((g) => g.id === view.me?.guestId);
  const me = mine?.name ?? "Camille";
  const mail = invitation({ title: view.title, place: view.place, message: view.message, subject, text, lines }, { name: me, dates: mine?.when ?? view.span, organizer: mine?.name ?? view.hostName });
  return (
    <div className="flex flex-col gap-4">
      <Preview to={me.split(" ")[0]!} mail={mail} />
      <p className="text-sm text-muted">Touche une ligne pour la changer ou la retirer&nbsp;: l&apos;aperçu suit. Le texte sert aussi au message WhatsApp.</p>
      <div className="divide-y divide-line-soft overflow-hidden rounded-2xl border border-line">
        <MailLine label="Objet du mail" value={subject} keep onChange={() => undefined}>
          <Input aria-label="Objet du mail" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} />
        </MailLine>
      {INVITE_LINES.map((l) => (
        <MailLine key={l.id} label={l.label} value={out.includes(l.id) ? null : l.id === "text" ? text : words[l.id]} keep={"keep" in l} onChange={(gone) => setOut(gone ? [...out, l.id] : out.filter((x) => x !== l.id))}>
          {l.id === "text" ? (
            <>
              <Textarea aria-label="Texte" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} className="min-h-40" />
              <p className="text-xs text-muted">Une ligne vide commence un nouveau paragraphe.</p>
            </>
          ) : (
            <Input aria-label={l.label} value={words[l.id]} onChange={(e) => setWords({ ...words, [l.id]: e.target.value })} maxLength={200} />
          )}
          {l.id === "where" && !view.place && <p className="text-xs text-muted">Pas encore de lieu dans les réglages : cette ligne ne s&apos;affiche pas.</p>}
        </MailLine>
      ))}
      </div>
      <p className="text-xs text-muted">
        À écrire tel quel, chacun lit le sien&nbsp;: {"{prénom}"}, {"{dates}"} (ses jours à lui), {"{lieu}"}, {"{titre}"}, {"{orga}"} (qui envoie).
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={pending || !changed} onClick={() => void run({ type: "inviteMail", subject, text, lines }, "Invitation enregistrée")}>
          Enregistrer le mail
        </Button>
        <Button type="button" variant="ghost" disabled={pending || changed} onClick={() => void run({ type: "testInvite" })}>
          M&apos;envoyer un essai
        </Button>
        {own && (
          <TextButton
            disabled={pending}
            onClick={async () => {
              if (await run({ type: "inviteMail", subject: "", text: "", lines: {} }, "Mail du CLHUB repris")) {
                setSubject(defaultSubject(view.title));
                setText(usualText);
                setWords(usual);
                setOut([]);
              }
            }}
          >
            Reprendre le mail du CLHUB
          </TextButton>
        )}
      </div>
    </div>
  );
}

/** A word to the guests. */
export function News({ view, run, pending }: P) {
  const mine = view.guests.find((g) => g.id === view.me?.guestId);
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [to, setTo] = useState<To>("all");
  const [sure, setSure] = useState(false);
  const [copied, setCopied] = useState(false);
  const wanted = view.guests.filter((g) => g.id !== view.me?.guestId && (to === "all" ? g.answer !== "no" : to === "coming" ? g.answer === "yes" || g.answer === "maybe" : g.answer === "pending"));
  const reachable = wanted.filter((g) => g.isMember || g.email).length;
  const without = wanted.length - reachable;
  const ready = !!subject.trim() && !!text.trim() && reachable > 0;
  return (
    <div className="flex flex-col gap-3">
      <label className={field}>
        À qui
        <Select value={to} onChange={(e) => { setTo(e.target.value as To); setSure(false); }}>
          <option value="all">Tout le monde (sauf ceux qui ne viennent pas)</option>
          <option value="coming">Ceux qui viennent ou peut-être</option>
          <option value="pending">Ceux qui n&apos;ont pas répondu</option>
        </Select>
      </label>
      <label className={field}>
        Objet
        <Input value={subject} onChange={(e) => { setSubject(e.target.value); setSure(false); }} maxLength={120} placeholder="Changement d'heure pour le 31" />
      </label>
      <label className={field}>
        Message
        <Textarea value={text} onChange={(e) => { setText(e.target.value); setSure(false); }} maxLength={2000} placeholder="Salut {prénom}, …" className="min-h-32" />
      </label>
      {(subject.trim() || text.trim()) && (
        <Preview to={(wanted[0]?.name ?? "Camille").split(" ")[0]!} mail={{ subject: `🥂 ${view.title} : ${forGuest(subject, wanted[0]?.name ?? "Camille", wanted[0]?.when ?? view.span)}`, heading: `${mine?.name ?? view.hostName} : ${forGuest(subject, wanted[0]?.name ?? "Camille", wanted[0]?.when ?? view.span)}`, lines: paragraphs(forGuest(text, wanted[0]?.name ?? "Camille", wanted[0]?.when ?? view.span)), cta: "Ouvrir ma page" }} />
      )}
      <p className="text-justify text-sm text-muted">
        Un mail à qui a une adresse, et une notification aux membres.
        {without > 0 ? ` ${without} invité${without > 1 ? "s" : ""} sans mail ne la recevr${without > 1 ? "ont" : "a"} pas : copie le message pour ${without > 1 ? "le leur" : "le lui"} envoyer.` : ""}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {sure ? (
          <>
            <Button
              type="button"
              disabled={pending || !ready}
              onClick={async () => {
                if (await run({ type: "news", subject, text, to })) {
                  setSubject("");
                  setText("");
                }
                setSure(false);
              }}
            >
              Oui, envoyer à {reachable} invité{reachable > 1 ? "s" : ""}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setSure(false)}>
              Ne pas envoyer
            </Button>
          </>
        ) : (
          <Button type="button" disabled={pending || !ready} onClick={() => setSure(true)}>
            Envoyer le message
          </Button>
        )}
        <TextButton
          disabled={!text.trim()}
          onClick={async () => {
            await navigator.clipboard?.writeText(text.trim());
            setCopied(true);
          }}
        >
          {copied ? "Message copié ✓" : "Copier le message"}
        </TextButton>
      </div>
    </div>
  );
}
