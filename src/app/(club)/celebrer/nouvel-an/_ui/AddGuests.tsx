"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Input, Textarea } from "@/core/ui/components/Field";
import type { EditionView } from "@/modules/nouvel-an/data";
import { plain, readPeople } from "@/modules/nouvel-an/domain/people";
import { Choice, TextButton, type Run } from "./kit";

type P = { view: EditionView; run: Run; pending: boolean };
type From = "one" | "club" | "excel";

const field = "flex flex-col gap-1.5 text-sm text-muted";

/** Adding guests: one by one, by ticking the club's members, or a whole list pasted from a spreadsheet. */
export function AddGuests({ view, run, pending }: P) {
  const [from, setFrom] = useState<From>("one");
  return (
    <div className="flex flex-col gap-4">
      <div className="fete-seg">
      <Choice
        label="Comment les ajouter"
        value={from}
        options={[
          { id: "one", label: "Une personne" },
          { id: "club", label: "Des membres" },
          { id: "excel", label: "Une liste Excel" },
        ]}
        onChange={setFrom}
      />
      </div>
      {from === "one" && <OneGuest run={run} pending={pending} />}
      {from === "club" && <FromClub view={view} run={run} pending={pending} />}
      {from === "excel" && <FromExcel view={view} run={run} pending={pending} />}
      <p className="text-center text-xs text-muted">Rien ne part tout de suite&nbsp;: tu envoies l&apos;invitation ensuite.</p>
    </div>
  );
}

function OneGuest({ run, pending }: Omit<P, "view">) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await run(email.trim() ? { type: "addEmail", name, email, phone } : { type: "addPeople", people: [{ name, email: null, memberId: null, phone }] });
        if (ok) {
          setName("");
          setEmail("");
          setPhone("");
        }
      }}
    >
      <label className={field}>
        Prénom
        <Input aria-label="Prénom de l'invité" value={name} onChange={(e) => setName(e.target.value)} placeholder="Charlie" maxLength={60} />
      </label>
      <label className={field}>
        Son mail (facultatif)
        <Input aria-label="Adresse mail de l'invité" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="son@adresse.fr" />
      </label>
      <label className={field}>
        Son numéro, pour WhatsApp (facultatif)
        <Input aria-label="Numéro de l'invité" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="06…" maxLength={40} />
      </label>
      <Button type="submit" disabled={pending || !name.trim()}>
        {email.trim() || !name.trim() ? "Ajouter par mail" : "Ajouter sans mail"}
      </Button>
    </form>
  );
}

function FromClub({ view, run, pending }: P) {
  const [ticked, setTicked] = useState<string[]>([]);
  const all = view.invitable;
  const chosen = all.filter((m) => ticked.includes(m.id));
  if (!all.length) return <p className="text-sm text-muted">Tous les membres du club sont déjà sur la liste.</p>;
  return (
    <div className="flex flex-col gap-3">
      <ul className="grid max-h-80 grid-cols-1 gap-x-4 overflow-y-auto sm:grid-cols-2">
        {all.map((m) => (
          <li key={m.id}>
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-ink">
              <input type="checkbox" checked={ticked.includes(m.id)} onChange={(e) => setTicked(e.target.checked ? [...ticked, m.id] : ticked.filter((x) => x !== m.id))} className="h-5 w-5!" />
              {m.name}
            </label>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          disabled={pending || !chosen.length}
          onClick={async () => {
            if (await run({ type: "addPeople", people: chosen.map((m) => ({ name: m.name, email: null, memberId: m.id })) })) setTicked([]);
          }}
        >
          {chosen.length ? `Ajouter ${chosen.length} membre${chosen.length > 1 ? "s" : ""}` : "Ajouter les membres cochés"}
        </Button>
        <TextButton onClick={() => setTicked(chosen.length === all.length ? [] : all.map((m) => m.id))}>{chosen.length === all.length ? "Tout décocher" : "Tout cocher"}</TextButton>
      </div>
    </div>
  );
}

interface Row {
  on: boolean;
  name: string;
  email: string;
  phone: string;
  /** A member of the club with the same name: theirs, unless the organizer says otherwise. */
  member: { id: string; name: string } | null;
  asMember: boolean;
}

function FromExcel({ view, run, pending }: P) {
  const [pasted, setPasted] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const change = (i: number, c: Partial<Row>) => setRows((rs) => rs && rs.map((r, n) => (n === i ? { ...r, ...c } : r)));
  const chosen = rows?.filter((r) => r.on && r.name.trim()) ?? [];

  if (!rows)
    return (
      <div className="flex flex-col gap-3">
        <p className="text-justify text-sm text-muted">Dans Excel, sélectionne les cases (prénom, nom, mail et numéro si tu les as), copie-les, puis colle-les ici. Tu vérifies avant d&apos;ajouter.</p>
        <Textarea aria-label="La liste copiée d'Excel" value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder={"Camille\tcamille@adresse.fr\nNoé"} className="min-h-32" />
        <Button
          type="button"
          className="self-start"
          disabled={!pasted.trim()}
          onClick={() =>
            setRows(
              readPeople(pasted).map((p) => {
                const member = view.invitable.find((m) => plain(m.name) === plain(p.name)) ?? null;
                return { on: true, name: p.name, email: p.email ?? "", phone: p.phone ?? "", member, asMember: !!member };
              }),
            )
          }
        >
          Lire la liste
        </Button>
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">{rows.length ? "Voici ce qui a été lu. Corrige, ou décoche les lignes de trop." : "Aucun nom trouvé dans ce que tu as collé."}</p>
      <ul className="divide-y divide-line-soft">
        {rows.map((r, i) => (
          <li key={i} className="flex flex-wrap items-center gap-2 py-2">
            <input type="checkbox" aria-label={`Ajouter la ligne ${i + 1}`} checked={r.on} onChange={(e) => change(i, { on: e.target.checked })} className="h-5 w-5!" />
            <Input aria-label={`Nom, ligne ${i + 1}`} value={r.name} onChange={(e) => change(i, { name: e.target.value })} className="w-40! grow" maxLength={60} disabled={!r.on} />
            {r.member && r.asMember ? (
              <span className="flex min-w-48 flex-1 flex-wrap items-center gap-x-2 text-sm text-ink">
                avec son compte du CLHUB
                <TextButton onClick={() => change(i, { asMember: false })}>Ce n&apos;est pas la même personne</TextButton>
              </span>
            ) : (
              <Input aria-label={`Mail, ligne ${i + 1}`} type="email" value={r.email} onChange={(e) => change(i, { email: e.target.value })} placeholder="sans mail" className="w-52! grow" disabled={!r.on} />
            )}
            {r.phone && !r.asMember && <span className="text-xs text-muted">{r.phone}</span>}
          </li>
        ))}
      </ul>
      {chosen.some((r) => !r.asMember && !r.email.trim()) && <p className="text-justify text-sm text-muted">Sans mail, la personne est quand même sur la liste : tu lui enverras son lien toi-même (« Copier son lien »).</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          disabled={pending || !chosen.length}
          onClick={async () => {
            const people = chosen.map((r) => ({ name: r.name, email: r.asMember ? null : r.email.trim() || null, memberId: r.asMember ? (r.member?.id ?? null) : null, phone: r.asMember ? null : r.phone }));
            if (await run({ type: "addPeople", people })) {
              setRows(null);
              setPasted("");
            }
          }}
        >
          Ajouter {chosen.length} invité{chosen.length > 1 ? "s" : ""}
        </Button>
        <TextButton onClick={() => setRows(null)}>Revenir à la liste collée</TextButton>
      </div>
    </div>
  );
}
