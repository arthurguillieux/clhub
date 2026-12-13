"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Card } from "@/core/ui/components/Card";
import { Input, Select, Textarea } from "@/core/ui/components/Field";
import { SectionTitle } from "@/core/ui/components/Heading";
import type { EditionView } from "@/modules/nouvel-an/data";
import { NyeEmail } from "@/core/mail/templates/NyeEmail";
import { defaultInviteText, defaultSubject, forGuest, paragraphs } from "@/modules/nouvel-an/domain/invite";
import { TextButton, type Run } from "./kit";

type P = { view: EditionView; run: Run; pending: boolean };
type To = "all" | "coming" | "pending";

const field = "flex flex-col gap-1.5 text-sm text-muted";

/** What the club writes for the organizers: the invitation's words, and a word to the guests. */
export function Messages(p: P) {
  return (
    <div className="flex flex-col gap-3">
      <SectionTitle>Les messages</SectionTitle>
      <Invitation {...p} />
      <News {...p} />
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="px-4">
      <details>
        <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-ink">{title}</summary>
        <div className="flex flex-col gap-3 pb-4">{children}</div>
      </details>
    </Card>
  );
}

/** The mail as it will arrive: the real template, filled with what is being typed. */
function Preview({ to, subject, heading, text, cta }: { to: string; subject: string; heading: string; text: string; cta: string }) {
  return (
    <figure className="flex flex-col gap-1.5">
      <figcaption className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Aperçu du mail, pour {to}</figcaption>
      <p className="text-sm text-ink">
        <span className="text-muted">Objet : </span>
        {subject}
      </p>
      {/* A picture of the mail: its button leads nowhere here. */}
      <div inert className="overflow-hidden rounded-xl border border-line">
        <NyeEmail heading={heading} lines={paragraphs(text)} link="#" cta={cta} />
      </div>
    </figure>
  );
}

function Invitation({ view, run, pending }: P) {
  const usual = defaultInviteText({ place: view.place, message: view.message });
  const [subject, setSubject] = useState(view.inviteSubject || defaultSubject(view.title));
  const [text, setText] = useState(view.inviteText || usual);
  const changed = subject !== (view.inviteSubject || defaultSubject(view.title)) || text !== (view.inviteText || usual);
  const mine = view.guests.find((g) => g.id === view.me?.guestId);
  const me = mine?.name ?? "Camille";
  const when = mine?.when ?? view.span;
  return (
    <Panel title="Le mail d'invitation">
      <p className="text-justify text-sm text-muted">Le titre « … t&apos;invite au {view.title} », le bouton « Répondre » et le lien perso sont ajoutés tout seuls. Écris {"{prénom}"} et {"{dates}"} : chacun lit son prénom et ses jours à lui, pas ceux des autres. Ce texte sert aussi au message WhatsApp.</p>
      <label className={field}>
        Objet du mail
        <Input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} />
      </label>
      <label className={field}>
        Texte
        <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} className="min-h-40" />
      </label>
      <Preview to={me.split(" ")[0]!} subject={forGuest(subject, me, when)} heading={`${mine?.name ?? view.hostName} t'invite au ${view.title}`} text={forGuest(text, me, when)} cta="Répondre" />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={pending || !changed} onClick={() => void run({ type: "inviteMail", subject, text }, "Invitation enregistrée")}>
          Enregistrer le mail
        </Button>
        <Button type="button" variant="ghost" disabled={pending || changed} onClick={() => void run({ type: "testInvite" })}>
          M&apos;envoyer un essai
        </Button>
        {(view.inviteText || view.inviteSubject) && (
          <TextButton
            disabled={pending}
            onClick={async () => {
              if (await run({ type: "inviteMail", subject: "", text: "" }, "Texte du CLHUB repris")) {
                setSubject(defaultSubject(view.title));
                setText(usual);
              }
            }}
          >
            Reprendre le texte du CLHUB
          </TextButton>
        )}
      </div>
    </Panel>
  );
}

function News({ view, run, pending }: P) {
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
    <Panel title="Envoyer une info aux invités">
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
        <Preview to={(wanted[0]?.name ?? "Camille").split(" ")[0]!} subject={`🥂 ${view.title} : ${forGuest(subject, wanted[0]?.name ?? "Camille", wanted[0]?.when ?? view.span)}`} heading={`${mine?.name ?? view.hostName} : ${forGuest(subject, wanted[0]?.name ?? "Camille", wanted[0]?.when ?? view.span)}`} text={forGuest(text, wanted[0]?.name ?? "Camille", wanted[0]?.when ?? view.span)} cta="Ouvrir ma page" />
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
    </Panel>
  );
}
