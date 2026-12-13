"use client";

import { useState } from "react";
import { Card } from "@/core/ui/components/Card";
import { Button } from "@/core/ui/components/Button";
import { Input, Select } from "@/core/ui/components/Field";
import { SectionTitle } from "@/core/ui/components/Heading";
import type { BedRow, EditionView } from "@/modules/nouvel-an/data";
import { Remove, TextButton, type Run } from "./kit";
import { tone } from "./fete";

type P = { view: EditionView; run: Run; pending: boolean };

const first = (name: string) => name.split(" ")[0] ?? name;
const STATUS = { asked: "en attente", accepted: "c'est oui", refused: "pas possible" } as const;

/**
 * The night: « je me débrouille » first, then what's left on the spot and elsewhere, and what one can
 * offer. Nothing is given without the owner's yes, and the address only shows once it is.
 */
export function Sleep({ view, run, pending, org = false }: P & { org?: boolean }) {
  const me = view.me?.guestId;
  const self = !!me && view.sleepSelf.includes(me);
  const groups: { title: string; beds: BedRow[] }[] = [
    { title: "Sur place", beds: view.beds.filter((b) => !b.elsewhere && b.kind === "place") },
    { title: "Ailleurs", beds: view.beds.filter((b) => b.elsewhere && b.kind === "place") },
    { title: "Matériel", beds: view.beds.filter((b) => b.kind === "gear") },
  ].filter((g) => g.beds.length);
  return (
    <section className="fete flex flex-col gap-3" style={tone("var(--cat-festif)")}>
      <SectionTitle>Le couchage</SectionTitle>
      <p className="text-justify text-sm text-muted">
        {org
          ? "Indique ce qui reste (chambre, place au salon, matelas, duvets, un autre lieu). Les invités demandent, tu acceptes ou tu réserves pour eux ; ils peuvent aussi proposer chez eux ou du matériel."
          : "Demande une place ou un duvet : la personne qui le propose donne son accord, et l'adresse ne s'affiche qu'à ce moment-là."}
      </p>
      {me && !org && (
        <label className="fete-tile flex-row! gap-3! text-base" style={tone("var(--primary)")}>
          <input type="checkbox" checked={self} disabled={pending} onChange={(e) => void run({ type: "sleepSelf", on: e.target.checked })} />
          <span aria-hidden="true">🏠</span>
          Je me débrouille
        </label>
      )}
      {groups.map((g) => (
        <div key={g.title} className="flex flex-col gap-2">
          <h3 className="mt-2 text-lg font-extrabold text-ink">{g.title}</h3>
          {g.beds.map((b) => (
            <Bed key={b.id} view={view} run={run} pending={pending} bed={b} org={org} />
          ))}
        </div>
      ))}
      {!groups.length && <p className="text-sm text-muted">Rien de proposé pour l&apos;instant.</p>}
      <Offer view={view} run={run} pending={pending} org={org} />
    </section>
  );
}

/** « Qui s'en occupe ? »: the organizers, or someone of the guest list who gets the requests. */
function Manager({ view, value, onChange }: { view: EditionView; value: string; onChange: (id: string) => void }) {
  return (
    <label className="flex flex-col gap-1 text-sm text-muted">
      Qui s&apos;en occupe ? Cette personne reçoit les demandes.
      <Select aria-label="Qui s'en occupe" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Les organisateurs</option>
        {view.guests.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </Select>
    </label>
  );
}

function Edit({ view, run, pending, bed: b, org, onDone }: P & { bed: BedRow; org: boolean; onDone: () => void }) {
  const [f, setF] = useState({ label: b.label, qty: String(b.qty), address: b.address ?? "", note: b.note, managerId: b.managerGuestId ?? "" });
  return (
    <form
      aria-label={`Modifier : ${b.label}`}
      className="flex flex-col gap-2 border-t border-line-soft pt-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const done = await run({ type: "updateBed", id: b.id, label: f.label, qty: Math.max(1, Math.round(Number(f.qty) || 1)), address: f.address, note: f.note, ...(org ? { managerId: f.managerId || null } : {}) }, "Enregistré");
        if (done) onDone();
      }}
    >
      <Input aria-label="Quoi" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} maxLength={80} />
      <Input aria-label="Combien" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} inputMode="numeric" />
      {b.kind === "place" && b.address !== null && <Input aria-label="Adresse" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} maxLength={200} placeholder="Adresse (si différente du lieu)" />}
      <Input aria-label="Précision" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={200} placeholder="Une précision" />
      {org && <Manager view={view} value={f.managerId} onChange={(managerId) => setF({ ...f, managerId })} />}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="ghost" disabled={pending || !f.label.trim()}>
          Enregistrer les changements
        </Button>
        <TextButton onClick={onDone}>Ne rien changer</TextButton>
      </div>
    </form>
  );
}

/** Keep a place for someone: at once when it's one's own to give, else a request in their name. */
function Reserve({ view, run, pending, bed: b }: P & { bed: BedRow }) {
  const [who, setWho] = useState("");
  const free = view.guests.filter((g) => g.answer !== "no" && g.id !== b.ownerGuestId && !b.requests.some((r) => r.guestId === g.id && r.status !== "refused"));
  return (
    <form
      aria-label={`Réserver pour quelqu'un : ${b.label}`}
      className="flex flex-wrap gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run({ type: "reserveBed", id: b.id, guestId: who }, b.mine ? "Réservé, la personne est prévenue" : "Demande envoyée en son nom")) setWho("");
      }}
    >
      <Select aria-label="Réserver pour" value={who} onChange={(e) => setWho(e.target.value)} className="min-w-44 flex-1">
        <option value="">Réserver pour…</option>
        {free.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </Select>
      <Button type="submit" variant="ghost" disabled={pending || !who}>
        {b.mine ? "Réserver" : "Demander pour cette personne"}
      </Button>
    </form>
  );
}

function Bed({ view, run, pending, bed: b, org }: P & { bed: BedRow; org: boolean }) {
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState(false);
  const me = view.me?.guestId;
  const theirs = b.ownerGuestId !== me || !me;
  return (
    <Card className="flex flex-col gap-2 bg-[linear-gradient(140deg,color-mix(in_srgb,var(--cat-festif)_20%,var(--surface)),var(--surface)_65%)]! p-4">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="fete-icon">
          {b.kind === "gear" ? "🎒" : /canap|salon/i.test(b.label) ? "🛋️" : "🛏️"}
        </span>
        <p className="min-w-0 flex-1 font-extrabold text-ink">{b.label}</p>
        <span className="flex flex-none flex-col items-end gap-1">
          {b.qty <= 8 && (
            <span aria-hidden="true" className="flex gap-1">
              {Array.from({ length: b.qty }, (_, i) => (
                <span key={i} className={`h-3.5 w-3.5 rounded-full border-2 border-primary ${i < b.qty - b.left ? "bg-primary shadow-[0_0_8px_var(--primary)]" : ""}`} />
              ))}
            </span>
          )}
          <span className="text-xs text-muted">{b.left ? `${b.left} libre${b.left > 1 ? "s" : ""} sur ${b.qty}` : "complet"}</span>
        </span>
      </div>
      <p className="text-xs text-muted">
        {b.managerGuestId ? (b.managerGuestId === me ? "C'est toi qui t'en occupes" : `À voir avec ${first(b.managerName ?? "?")}`) : b.ownerGuestId ? (b.ownerGuestId === me ? "Proposé par toi" : `Proposé par ${first(b.ownerName ?? "?")}`) : b.elsewhere ? "Proposé par les organisateurs" : "Sur le lieu de la fête"}
      </p>
      {b.note && <p className="text-sm text-muted">{b.note}</p>}
      {b.address && <p className="text-sm text-ink">📍 {b.address}</p>}

      {b.requests.length > 0 && (
        <ul className="divide-y divide-line-soft border-t border-line-soft">
          {b.requests.map((r) => (
            <li key={r.guestId} className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-sm">
              <span className="text-ink">
                {r.name} <span className="text-muted">· {STATUS[r.status]}</span>
                {r.note && <span className="block text-xs text-muted">« {r.note} »</span>}
              </span>
              {b.mine && (
                <span className="flex flex-wrap items-center gap-2">
                  {r.status !== "accepted" && (
                    <Button type="button" variant="ghost" disabled={pending || !b.left} onClick={() => void run({ type: "answerBed", id: b.id, askerId: r.guestId, accept: true }, `${first(r.name)} est prévenu·e`)}>
                      Accepter {first(r.name)}
                    </Button>
                  )}
                  {r.status !== "refused" && (
                    <TextButton disabled={pending} onClick={() => void run({ type: "answerBed", id: b.id, askerId: r.guestId, accept: false }, `${first(r.name)} est prévenu·e`)}>
                      {r.status === "accepted" ? "Annuler pour" : "Refuser"} {first(r.name)}
                    </TextButton>
                  )}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {me && theirs && (!b.myRequest || b.myRequest === "refused") && b.left > 0 && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run({ type: "askBed", id: b.id, note }, "Demande envoyée");
          }}
        >
          <Input aria-label={`Un mot pour : ${b.label}`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Un mot (les nuits, l'heure…)" className="min-w-40 flex-1" maxLength={200} />
          <Button type="submit" disabled={pending}>
            Demander
          </Button>
        </form>
      )}
      {(b.myRequest === "asked" || b.myRequest === "accepted") && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className={b.myRequest === "accepted" ? "font-semibold text-primary" : "text-muted"}>{b.myRequest === "accepted" ? "C'est pour toi ✓" : "Ta demande attend une réponse"}</span>
          <TextButton disabled={pending} onClick={() => void run({ type: "dropBedRequest", id: b.id }, "Demande retirée")}>
            Retirer ma demande
          </TextButton>
        </div>
      )}
      {(b.mine || org) && b.left > 0 && <Reserve view={view} run={run} pending={pending} bed={b} />}
      {b.mayEdit && !editing && (
        <div className="flex flex-wrap items-center gap-3">
          <TextButton onClick={() => setEditing(true)}>Modifier</TextButton>
          <Remove label="Ne plus proposer" confirmLabel={`Retirer « ${b.label} »`} onConfirm={() => void run({ type: "removeBed", id: b.id })} />
        </div>
      )}
      {editing && <Edit view={view} run={run} pending={pending} bed={b} org={org} onDone={() => setEditing(false)} />}
    </Card>
  );
}

function Offer({ view, run, pending, org }: P & { org: boolean }) {
  const [kind, setKind] = useState<"place" | "gear">("place");
  const [label, setLabel] = useState("");
  const [qty, setQty] = useState("1");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [managerId, setManagerId] = useState("");
  return (
    <details className="rounded-3xl border-2 border-dashed border-(--c) px-4" open={org && !view.beds.length}>
      <summary className="flex min-h-12 cursor-pointer items-center justify-center text-sm font-extrabold text-ink">＋ {org ? "Ajouter un couchage ou du matériel" : "Proposer chez moi, ou prêter du matériel"}</summary>
      <form
        aria-label="Proposer un couchage"
        className="flex flex-col gap-2 pb-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run({ type: "addBed", common: org, managerId: org ? managerId || null : null, kind, label, qty: Math.max(1, Math.round(Number(qty) || 1)), address, note }, "C'est proposé")) {
            setLabel("");
            setQty("1");
            setNote("");
            setAddress("");
            setManagerId("");
          }
        }}
      >
        <div className="grid grid-cols-2 gap-2">
          <Select aria-label="Une place ou du matériel" value={kind} onChange={(e) => setKind(e.target.value as "place" | "gear")}>
            <option value="place">Une place pour dormir</option>
            <option value="gear">Du matériel à prêter</option>
          </Select>
          <Input aria-label="Combien" value={qty} onChange={(e) => setQty(e.target.value)} inputMode="numeric" placeholder="Combien" />
        </div>
        <Input aria-label="Quoi" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} placeholder={kind === "place" ? "Chambre du haut, canapé du salon…" : "Matelas gonflable, duvet…"} />
        {kind === "place" && <Input aria-label="Adresse" value={address} onChange={(e) => setAddress(e.target.value)} maxLength={200} placeholder={org ? "Adresse (si ce n'est pas sur le lieu)" : "Ton adresse (montrée après ton accord)"} />}
        <Input aria-label="Précision" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Une précision (chat dans la maison, à partir de 2 h…)" />
        {org && <Manager view={view} value={managerId} onChange={setManagerId} />}
        <Button type="submit" variant="ghost" className="self-start" disabled={pending || !label.trim()}>
          Proposer
        </Button>
      </form>
    </details>
  );
}
