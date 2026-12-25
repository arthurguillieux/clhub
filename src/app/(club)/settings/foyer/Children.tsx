"use client";

import { useState, useTransition } from "react";
import { DIETARY_TAGS, DIETARY_TAG_LABELS, type DietaryTag } from "@/core/dietaryTags";
import { Button } from "@/core/ui/components/Button";
import { Card } from "@/core/ui/components/Card";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { callError } from "@/core/ui/callError";
import { removeChildAction, saveChildAction } from "./childActions";

interface ChildItem {
  id: string;
  label: string;
  age: string | null;
  name: string;
  kind: "fille" | "fils" | "";
  bornOn: string | null;
  dietaryTags: DietaryTag[];
  dietaryNotes: string;
  /** Who else looks after them. */
  others: { id: string; name: string }[];
}
type Person = { id: string; name: string };

const field = "min-h-11 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink";

/** « Les enfants »: profiles without an account, which their parents look after. */
export function Children({ list, home }: { list: ChildItem[]; home: Person[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState("");
  return (
    <Card className="mt-6 flex flex-col gap-4 p-5">
      <div>
        <h2 className="font-display text-lg font-extrabold text-ink">Les enfants</h2>
        <p className="mt-1 text-sm text-muted">Un profil sans compte, que tu tiens pour ton enfant : il peut venir à un potluck ou participer à un Secret Santa. Il ne se connecte jamais, et c&apos;est toi qui reçois ses mails.</p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      {list.length > 0 && (
        <ul className="flex flex-col divide-y divide-line">
          {list.map((c) => (
            <li key={c.id} className="flex flex-col gap-3 py-3">
              {open === c.id ? (
                <ChildForm child={c} home={home} onDone={() => setOpen(null)} />
              ) : (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{c.label}</p>
                    <p className="text-xs text-muted">{[c.age, c.others.length ? `avec ${c.others.map((o) => o.name).join(" et ")}` : null, ...c.dietaryTags.map((t) => DIETARY_TAG_LABELS[t].toLowerCase()), c.dietaryNotes].filter(Boolean).join(" · ")}</p>
                  </div>
                  <button type="button" className="min-h-11 text-sm font-semibold text-cat-bricolage hover:underline" onClick={() => setOpen(c.id)} aria-label={`Modifier le profil : ${c.label}`}>
                    Modifier
                  </button>
                  <ConfirmDeleteButton
                    triggerLabel="Supprimer"
                    question={`Supprimer ce profil : ${c.label} ? Il quitte les potlucks et les Secret Santa à venir.`}
                    confirmLabel="Supprimer le profil"
                    keepLabel="Garder le profil"
                    onConfirm={async () => {
                      const r = await removeChildAction(c.id);
                      setError(r.ok ? "" : r.error);
                    }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {open === "new" ? (
        <ChildForm child={null} home={home} onDone={() => setOpen(null)} />
      ) : (
        <div>
          <Button type="button" variant="accent" onClick={() => setOpen("new")}>
            Ajouter un enfant
          </Button>
        </div>
      )}
    </Card>
  );
}

function ChildForm({ child, home, onDone }: { child: ChildItem | null; home: Person[]; onDone: () => void }) {
  const [name, setName] = useState(child?.name ?? "");
  const [kind, setKind] = useState(child?.kind ?? "");
  const [bornOn, setBornOn] = useState(child?.bornOn ?? "");
  const [tags, setTags] = useState<DietaryTag[]>(child?.dietaryTags ?? []);
  const [notes, setNotes] = useState(child?.dietaryNotes ?? "");
  // Someone new to this child looks after them by default: the two parents of a household.
  const [withIds, setWithIds] = useState(child ? home.filter((h) => child.others.some((o) => o.id === h.id)).map((h) => h.id) : home.map((h) => h.id));
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
  const label = "text-sm font-medium text-ink";

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          try {
            const r = await saveChildAction(child?.id ?? null, { name, kind, bornOn: bornOn || null, dietaryTags: tags, dietaryNotes: notes, withIds });
            if (r.ok) onDone();
            else setError(r.error);
          } catch (err) {
            setError(callError(err));
          }
        });
      }}
    >
      <label className="flex flex-col gap-1">
        <span className={label}>Son prénom (facultatif)</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className={field} />
        <span className="text-xs text-muted">Sans prénom, les autres verront par exemple « Le fils de Léa et Sam ».</span>
      </label>
      <div className="flex flex-wrap gap-4">
        <label className="flex min-w-40 flex-1 flex-col gap-1">
          <span className={label}>C&apos;est…</span>
          <select value={kind} onChange={(e) => setKind(e.target.value as ChildItem["kind"])} className={field}>
            <option value="">Je préfère ne pas préciser</option>
            <option value="fille">Une fille</option>
            <option value="fils">Un garçon</option>
          </select>
        </label>
        <label className="flex min-w-40 flex-1 flex-col gap-1">
          <span className={label}>Sa date de naissance (facultatif)</span>
          <input type="date" value={bornOn} onChange={(e) => setBornOn(e.target.value)} className={field} />
          <span className="text-xs text-muted">Les autres ne voient que son âge.</span>
        </label>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className={`${label} mb-2`}>Son régime</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {DIETARY_TAGS.map((t) => (
            <label key={t} className="flex items-center gap-2 rounded-md border border-line p-2.5 text-sm text-ink">
              <input type="checkbox" checked={tags.includes(t)} onChange={() => setTags(toggle(tags, t))} className="h-4 w-4 accent-primary" />
              {DIETARY_TAG_LABELS[t]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1">
        <span className={label}>Allergies et autres précisions (facultatif)</span>
        <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} className={field} />
        <span className="text-xs text-muted">Visible par l&apos;organisateur d&apos;un potluck où il est invité.</span>
      </label>
      {home.map((h) => (
        <label key={h.id} className="flex min-h-11 items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={withIds.includes(h.id)} onChange={() => setWithIds(toggle(withIds, h.id))} className="h-4 w-4 accent-primary" />
          {h.name} s&apos;occupe aussi de ce profil
        </label>
      ))}
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="accent" disabled={pending}>
          {pending ? "Enregistrement…" : child ? "Enregistrer le profil" : "Créer le profil"}
        </Button>
        <Button type="button" variant="ghost" disabled={pending} onClick={onDone}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
