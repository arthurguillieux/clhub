"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { toast } from "@/core/ui/components/Toaster";
import { fromKey, pieceOfKey } from "@/modules/village/domain/chests";
import { useDrawn } from "@/modules/village/ui/useDrawn";
import { sendChestAction, updateChestAction, withdrawChestAction } from "./actions";

type Portraits = typeof import("@/modules/village/engine/portraits");
interface Sent {
  id: string;
  title: string;
  text: string;
  pieces: string[];
  day: string;
  opened: number;
  withdrawn: boolean;
}
const FIELD = "mt-1 w-full rounded-lg border border-line bg-surface p-3 text-base";
const nameOf = (key: string) => pieceOfKey(key)?.n ?? "Objet";

/** What the club offers for the houses: a new chest, and those already sent. `open`: everyone sees the village. */
export function Chests({ left, sent, open }: { left: string[]; sent: Sent[]; open: boolean }) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [portraits, setPortraits] = useState<Portraits | null>(null);
  const drawn = useDrawn(left.length, !!portraits);
  const [pending, start] = useTransition();
  useEffect(() => {
    let p: Portraits | null = null;
    import("@/modules/village/engine/portraits").then(
      (m) => setPortraits((p = m)),
      () => {}, // no 3D here: the names are enough
    );
    return () => p?.closeStudio();
  }, []);
  const picks = chosen.filter((k) => left.includes(k));
  const send = () =>
    start(async () => {
      const told = await sendChestAction(title, text, picks).catch(() => null);
      if (told === null) return toast("Le coffre n'est pas parti. Réessaie.");
      setTitle("");
      setText("");
      setChosen([]);
      toast(told > 1 ? `Coffre envoyé : ${told} membres prévenus` : told ? "Coffre envoyé : 1 membre prévenu" : "Coffre envoyé");
    });

  return (
    <section aria-label="Les coffres" className="mt-10">
      <h2 className="font-display text-lg font-extrabold">Les coffres</h2>
      <p className="mt-1 text-sm text-muted">
        Offre de nouveaux objets à toutes les maisons. {open ? "Chacun reçoit une notification, et le coffre l'attend devant chez lui." : "Pour l'instant, seuls les admins sont prévenus. Les autres trouveront le coffre le jour de l'ouverture."}
      </p>
      {left.length > 0 ? (
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <fieldset>
            <legend className="text-sm font-semibold">Objets à offrir</legend>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {left.map((key, i) => {
                const [where, k] = fromKey(key);
                const on = picks.includes(key);
                return (
                  <button key={key} type="button" aria-pressed={on} onClick={() => setChosen(on ? picks.filter((c) => c !== key) : [...picks, key])} className={`flex flex-col items-center rounded-xl border bg-surface-raised p-1.5 ${on ? "border-primary ring-1 ring-primary" : "border-line hover:border-primary/50"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- drawn here */}
                    {portraits && i < drawn ? <img src={portraits.pieceThumb(where, k)} alt="" className="aspect-square w-full" /> : <span className="aspect-square w-full" />}
                    <span className="text-center text-xs leading-tight">{nameOf(key)}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <Words title={title} text={text} onTitle={setTitle} onText={setText} />
          <Button type="submit" disabled={pending || !title.trim() || !picks.length}>
            {pending ? "Envoi…" : "Envoyer le coffre"}
          </Button>
        </form>
      ) : (
        <p className="mt-3 text-sm text-muted">Tous les objets dessinés ont été offerts. Demande-en de nouveaux pour préparer le prochain coffre.</p>
      )}
      {sent.length > 0 && (
        <ul aria-label="Coffres envoyés" className="mt-6 divide-y divide-line-soft">
          {sent.map((c) => (
            <SentChest key={c.id} chest={c} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Words({ title, text, onTitle, onText }: { title: string; text: string; onTitle: (v: string) => void; onText: (v: string) => void }) {
  return (
    <>
      <label className="block text-sm font-semibold">
        Titre
        <input value={title} maxLength={80} onChange={(e) => onTitle(e.target.value)} placeholder="Des oiseaux au village" className={`${FIELD} font-normal`} />
      </label>
      <label className="block text-sm font-semibold">
        Petit mot
        <textarea value={text} maxLength={600} rows={3} onChange={(e) => onText(e.target.value)} placeholder="Ils cherchent où se poser : de quoi les accueillir, dedans comme dehors." className={`${FIELD} font-normal`} />
      </label>
    </>
  );
}

function SentChest({ chest }: { chest: Sent }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(chest.title);
  const [text, setText] = useState(chest.text);
  const [pending, start] = useTransition();
  return (
    <li className="py-4">
      {editing ? (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              if (await updateChestAction(chest.id, title, text).catch(() => false)) setEditing(false);
              else toast("Le texte n'a pas été enregistré. Réessaie.");
            });
          }}
        >
          <Words title={title} text={text} onTitle={setTitle} onText={setText} />
          <div className="flex gap-2">
            <Button type="submit" disabled={pending || !title.trim()}>
              Enregistrer le texte
            </Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Annuler
            </Button>
          </div>
        </form>
      ) : (
        <>
          <h3 className="font-semibold">{chest.title}</h3>
          {chest.text && <p className="mt-1 text-sm whitespace-pre-line text-muted">{chest.text}</p>}
          <p className="mt-1 text-sm">{chest.pieces.map(nameOf).join(", ")}</p>
          <p className="mt-1 text-sm text-muted">
            Envoyé le {chest.day}, {chest.opened === 0 ? "pas encore ouvert" : chest.opened === 1 ? "ouvert par 1 membre" : `ouvert par ${chest.opened} membres`}
            {chest.withdrawn ? ", repris" : ""}
          </p>
          {!chest.withdrawn && (
            <div className="mt-2 flex flex-wrap gap-2">
              <Button variant="ghost" onClick={() => setEditing(true)}>
                Modifier le texte
              </Button>
              <ConfirmDeleteButton
                quiet
                triggerLabel="Reprendre le coffre"
                question="Reprendre ce coffre ?"
                detail="Il n'attendra plus personne. Ceux qui l'ont ouvert gardent leurs objets."
                confirmLabel="Reprendre le coffre"
                keepLabel="Le laisser"
                pendingLabel="On le reprend…"
                onConfirm={() => withdrawChestAction(chest.id)}
              />
            </div>
          )}
        </>
      )}
    </li>
  );
}
