"use client";

import { useState } from "react";
import { Card } from "@/core/ui/components/Card";
import { Button } from "@/core/ui/components/Button";
import { Input, Select } from "@/core/ui/components/Field";
import { SectionTitle } from "@/core/ui/components/Heading";
import type { BedRow, EditionView } from "@/modules/nouvel-an/data";
import { Remove, TextButton, type Run } from "./kit";

type P = { view: EditionView; run: Run; pending: boolean };

const first = (name: string) => name.split(" ")[0] ?? name;
const STATUS = { asked: "en attente", accepted: "c'est oui", refused: "pas possible" } as const;

/**
 * The night: « je me débrouille » first, then what's left on the spot and elsewhere, and what one can
 * offer. Nothing is given without the owner's yes, and the address only shows once it is.
 */
export function Sleep({ view, run, pending }: P) {
  const me = view.me?.guestId;
  const self = !!me && view.sleepSelf.includes(me);
  const groups: { title: string; beds: BedRow[] }[] = [
    { title: "Sur place", beds: view.beds.filter((b) => !b.ownerGuestId && b.kind === "place") },
    { title: "Ailleurs, chez quelqu'un", beds: view.beds.filter((b) => !!b.ownerGuestId && b.kind === "place") },
    { title: "Matériel", beds: view.beds.filter((b) => b.kind === "gear") },
  ].filter((g) => g.beds.length);
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle>Le couchage</SectionTitle>
      <p className="text-justify text-sm text-muted">
        {view.organizer
          ? "Indique ce qui reste dans le lieu (chambre, place au salon, matelas, duvets). Les invités demandent, tu acceptes ; ils peuvent aussi proposer chez eux ou du matériel."
          : "Demande une place ou un duvet : la personne qui le propose donne son accord, et l'adresse ne s'affiche qu'à ce moment-là."}
      </p>
      {me && (
        <label className="flex min-h-11 items-center gap-2.5 rounded-xl border border-line-soft px-3 font-semibold text-ink">
          <input type="checkbox" checked={self} disabled={pending} onChange={(e) => void run({ type: "sleepSelf", on: e.target.checked })} />
          Je me débrouille
        </label>
      )}
      {groups.map((g) => (
        <div key={g.title} className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">{g.title}</h3>
          {g.beds.map((b) => (
            <Bed key={b.id} view={view} run={run} pending={pending} bed={b} />
          ))}
        </div>
      ))}
      {!groups.length && <p className="text-sm text-muted">Rien de proposé pour l&apos;instant.</p>}
      <Offer view={view} run={run} pending={pending} />
    </section>
  );
}

function Bed({ view, run, pending, bed: b }: P & { bed: BedRow }) {
  const [note, setNote] = useState("");
  const me = view.me?.guestId;
  const theirs = b.ownerGuestId !== me || !me;
  return (
    <Card className="flex flex-col gap-2 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold text-ink">{b.label}</p>
        <span className="text-xs text-muted">{b.left ? `${b.left} libre${b.left > 1 ? "s" : ""} sur ${b.qty}` : "complet"}</span>
      </div>
      <p className="text-xs text-muted">{b.ownerGuestId ? (b.ownerGuestId === me ? "Proposé par toi" : `Proposé par ${first(b.ownerName ?? "?")}`) : "Sur le lieu de la fête"}</p>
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
                      Refuser {first(r.name)}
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
          <Button type="submit" variant="ghost" disabled={pending}>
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
      {(b.mine || view.organizer) && (
        <div>
          <Remove label="Ne plus proposer" confirmLabel={`Retirer « ${b.label} »`} onConfirm={() => void run({ type: "removeBed", id: b.id })} />
        </div>
      )}
    </Card>
  );
}

function Offer({ view, run, pending }: P) {
  const [kind, setKind] = useState<"place" | "gear">("place");
  const [label, setLabel] = useState("");
  const [qty, setQty] = useState("1");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  // An organizer says whether it is the venue's or their own.
  const [common, setCommon] = useState(view.organizer);
  return (
    <details className="rounded-xl border border-line px-4" open={view.organizer && !view.beds.length}>
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-ink">{view.organizer ? "Ajouter un couchage ou du matériel" : "Proposer chez moi, ou prêter du matériel"}</summary>
      <form
        aria-label="Proposer un couchage"
        className="flex flex-col gap-2 pb-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run({ type: "addBed", common: view.organizer && common, kind, label, qty: Math.max(1, Math.round(Number(qty) || 1)), address, note }, "C'est proposé")) {
            setLabel("");
            setQty("1");
            setNote("");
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
        {kind === "place" && <Input aria-label="Adresse" value={address} onChange={(e) => setAddress(e.target.value)} maxLength={200} placeholder={view.organizer && common ? "Adresse (si différente du lieu)" : "Ton adresse (montrée après ton accord)"} />}
        <Input aria-label="Précision" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Une précision (chat dans la maison, à partir de 2 h…)" />
        {view.organizer && !!view.me && (
          <label className="flex min-h-10 items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={common} onChange={(e) => setCommon(e.target.checked)} />
            C&apos;est dans le lieu de la fête (les organisateurs répondent)
          </label>
        )}
        <Button type="submit" variant="ghost" className="self-start" disabled={pending || !label.trim()}>
          Proposer
        </Button>
      </form>
    </details>
  );
}
