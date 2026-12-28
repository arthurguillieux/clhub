"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { toast } from "@/core/ui/components/Toaster";
import { freeGoatAction, gardenAction, keepGoatAction, sowAction } from "../actions";
import { KINDS, nameOfSoup, SAYS, SOUP, type KindKey } from "../domain/garden";
import { COATS, COLLARS, GOAT_NAME, HORNS, isOurs, OUTINGS, outing, traitOf, type Goat, type GoatLook } from "../domain/goats";
import type { Commons } from "../types";
import { patchVillage, reloadVillage } from "./store";

type Portraits = typeof import("../engine/portraits");
const FAILED = "Ça n'a pas marché. Réessaie.";
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
const days = (n: number) => (n > 1 ? `${n} jours` : `${n} jour`);

// ───────── The goats ─────────

const Portrait = ({ look, portraits, name, big }: { look: GoatLook; portraits: Portraits | null; name: string; big?: boolean }) =>
  // eslint-disable-next-line @next/next/no-img-element -- drawn on this device
  portraits ? <img src={portraits.goatThumb(look)} alt={`${name}, en image`} className={big ? "mx-auto h-44 w-44" : "h-16 w-16 shrink-0"} /> : <span className={big ? "mx-auto block h-44 w-44" : "h-16 w-16 shrink-0"} />;

/** All of them, today's runaway, and a new one for whoever has none. */
export function MeadowBody({ commons, me, nameOf, portraits, onGoat }: { commons: Commons; me: string; nameOf: (id: string) => string; portraits: Portraits | null; onGoat: (id: string) => void }) {
  const [taking, setTaking] = useState<Goat | "new" | null>(null);
  const mine = commons.goats.find((g) => g.by === me);
  const out = outing(commons.goats, today());
  const runaway = out && commons.goats.find((g) => g.id === out.id);
  if (taking) return <GoatForm goat={taking === "new" ? null : taking} portraits={portraits} onDone={(id) => (id ? onGoat(id) : setTaking(null))} />;
  return (
    <div className="flex flex-col gap-4 overflow-y-auto px-5 pt-4 pb-6">
      <h2 className="pr-12 font-display text-xl font-extrabold">Le parc à chèvres</h2>
      {runaway && (
        <p>
          <b>La bêtise du jour :</b> {runaway.name} a sauté la barrière. On l&apos;a vue {OUTINGS.find((o) => o === out.at)!.where}.
        </p>
      )}
      {mine ? (
        <Button onClick={() => onGoat(mine.id)}>Aller voir {mine.name}</Button>
      ) : (
        <>
          <p>Chaque membre peut parrainer une chèvre : tu choisis son nom, sa robe, ses cornes et ce qu&apos;elle porte au cou. Elle ne manque jamais de rien, même si tu ne passes pas pendant un mois.</p>
          <Button onClick={() => setTaking("new")}>Parrainer une chèvre</Button>
        </>
      )}
      <ul className="divide-y divide-line-soft">
        {commons.goats.map((g) => {
          const free = !g.by && !isOurs(g.id);
          return (
            <li key={g.id} className="flex items-center gap-3 py-2">
              <Portrait look={g.look} portraits={portraits} name={g.name} />
              <span className="min-w-0 flex-1">
                <b className="block truncate">{g.name}</b>
                <span className="text-sm text-muted">{g.by === me ? "Ta chèvre" : g.by ? `La chèvre de ${nameOf(g.by)}` : free ? "Elle cherche quelqu'un pour la parrainer" : "Elle est au village"}</span>
              </span>
              {free && !mine && (
                <Button variant="ghost" onClick={() => setTaking(g)}>
                  La parrainer
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** One of them; mine can be changed here. */
export function GoatBody({ goat, commons, me, nameOf, portraits, onMeadow }: { goat: string; commons: Commons; me: string; nameOf: (id: string) => string; portraits: Portraits | null; onMeadow: () => void }) {
  const [changing, setChanging] = useState(false);
  const g = commons.goats.find((q) => q.id === goat);
  if (!g) return <p className="px-5 pt-6 pb-6">Elle est repartie dans la montagne.</p>;
  if (changing) return <GoatForm goat={g} portraits={portraits} onDone={() => setChanging(false)} />;
  const mine = g.by === me;
  const out = outing(commons.goats, today());
  return (
    <div className="flex flex-col gap-3 overflow-y-auto px-5 pt-4 pb-6">
      <h2 className="px-12 text-center font-display text-xl font-extrabold">{g.name}</h2>
      <Portrait look={g.look} portraits={portraits} name={g.name} big />
      <p className="text-center text-sm text-muted">{mine ? "Ta chèvre" : g.by ? `La chèvre de ${nameOf(g.by)}` : isOurs(g.id) ? "Elle est au village depuis le premier jour" : "Elle cherche quelqu'un pour la parrainer"}</p>
      <p className="text-center">{traitOf(g.id)}</p>
      {out?.id === g.id && <p className="text-center">Aujourd&apos;hui, elle a sauté la barrière. Elle rentrera toute seule cette nuit.</p>}
      {mine && <Button onClick={() => setChanging(true)}>Changer son nom ou son allure</Button>}
      <Button variant="ghost" onClick={onMeadow}>
        Voir toutes les chèvres
      </Button>
      {mine && (
        <ConfirmDeleteButton
          quiet
          triggerLabel="Ne plus la parrainer"
          question={`${g.name} repartira dans la montagne. Tu pourras en parrainer une autre.`}
          confirmLabel="La laisser repartir"
          keepLabel="La garder"
          pendingLabel="Elle s'en va…"
          onConfirm={async () => {
            try {
              await freeGoatAction();
              onMeadow();
              await reloadVillage();
            } catch {
              toast(FAILED);
            }
          }}
        />
      )}
    </div>
  );
}

function GoatForm({ goat, portraits, onDone }: { goat: Goat | null; portraits: Portraits | null; onDone: (id: string | null) => void }) {
  const [name, setName] = useState(goat?.name ?? "");
  const [look, setLook] = useState<GoatLook>(goat?.look ?? { coat: "blanche", horns: "petites", collar: "cloche" });
  const [pending, start] = useTransition();
  /** Waiting for a friend: it becomes mine. */
  const waiting = goat && !goat.by ? goat.id : undefined;
  const Choice = <K extends keyof GoatLook>(part: K, title: string, all: [GoatLook[K], string, string?][]) => (
    <fieldset>
      <legend className="mb-1 font-semibold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {all.map(([k, n, c]) => (
          <button key={k} type="button" aria-pressed={look[part] === k} onClick={() => setLook({ ...look, [part]: k })} className="vg-pick">
            {c && <span aria-hidden="true" style={{ background: c }} />}
            {n}
          </button>
        ))}
      </div>
    </fieldset>
  );
  return (
    <form
      data-keep
      className="flex flex-col gap-4 overflow-y-auto px-5 pt-4 pb-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          try {
            const done = await keepGoatAction(name, look, waiting);
            await reloadVillage();
            if (!done) return toast(waiting ? "Quelqu'un vient de la parrainer." : FAILED);
            toast(goat && !waiting ? "C'est changé." : `${name.trim()} t'attend dans le parc.`);
            onDone(goat?.id ?? null);
          } catch {
            toast(FAILED);
          }
        });
      }}
    >
      <h2 className="pr-12 font-display text-xl font-extrabold">{goat && !waiting ? `L'allure de ${goat.name}` : "Ta nouvelle chèvre"}</h2>
      <Portrait look={look} portraits={portraits} name={name || "Ta chèvre"} big />
      <label className="font-semibold">
        Son nom
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={GOAT_NAME} required className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-ground px-3 text-base font-normal text-ink" />
      </label>
      {Choice("coat", "Sa robe", (Object.keys(COATS) as GoatLook["coat"][]).map((k) => [k, COATS[k].n, k === "tachetee" ? `linear-gradient(120deg, ${COATS[k].c} 50%, ${COATS[k].d} 50%)` : COATS[k].c]))}
      {Choice("horns", "Ses cornes", (Object.keys(HORNS) as GoatLook["horns"][]).map((k) => [k, HORNS[k]]))}
      {Choice("collar", "Autour du cou", (Object.keys(COLLARS) as GoatLook["collar"][]).map((k) => [k, COLLARS[k].n, COLLARS[k].c || undefined]))}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending || !name.trim()}>
          {pending ? "Un instant…" : goat && !waiting ? "Enregistrer" : "Parrainer cette chèvre"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => onDone(goat && !waiting ? goat.id : null)}>
          Revenir en arrière
        </Button>
      </div>
    </form>
  );
}

// ───────── The garden ─────────

/** Watered or picked by my villager: shown at once, then as the server has it. */
export function tendBed(bed: number, what: "arroser" | "cueillir") {
  if (what === "arroser") patchVillage((d) => (d.commons ? { ...d, commons: { ...d.commons, beds: d.commons.beds.map((b) => (b.bed === bed ? { ...b, dry: false } : b)) } } : d));
  gardenAction(bed, what).then(
    (done) => {
      if (!done) toast(what === "cueillir" ? "Quelqu'un a cueilli juste avant toi." : "Il n'y a plus rien à arroser ici.");
      return reloadVillage();
    },
    () => toast(FAILED),
  );
}

export function BedBody({ bed, commons, onDo, onClose }: { bed: number; commons: Commons; onDo: (choice: string) => void; onClose: () => void }) {
  const [pending, start] = useTransition();
  const crop = commons.beds.find((b) => b.bed === bed);
  if (!crop)
    return (
      <div className="flex flex-col gap-3 overflow-y-auto px-5 pt-4 pb-6">
        <h2 className="pr-12 font-display text-xl font-extrabold">Semer dans ce carré</h2>
        <p className="text-sm text-muted">Tout pousse tout seul, plus vite si quelqu&apos;un arrose. Rien ne fane jamais, et tout le monde peut cueillir : c&apos;est pour la grande soupe de la paillote.</p>
        <ul className="grid grid-cols-2 gap-2">
          {(Object.keys(KINDS) as KindKey[]).map((k) => (
            <li key={k}>
              <button
                type="button"
                disabled={pending}
                className="vg-seeds"
                data-kind={k}
                onClick={() =>
                  start(async () => {
                    try {
                      const done = await sowAction(bed, k);
                      await reloadVillage();
                      if (!done) return toast("Quelqu'un vient de semer ici.");
                      toast(`C'est semé : ${KINDS[k].the}.`);
                      onClose();
                    } catch {
                      toast(FAILED);
                    }
                  })
                }
              >
                <b>{KINDS[k].n}</b>
                <span>
                  {days(Math.ceil((KINDS[k].need - 1) / 2))} en arrosant, {KINDS[k].need} sans
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  const { the, n } = KINDS[crop.kind];
  const ready = crop.ripe >= 1;
  return (
    <div className="flex flex-col gap-3 overflow-y-auto px-5 pt-4 pb-6">
      <h2 className="pr-12 font-display text-xl font-extrabold">{n}</h2>
      <p>
        {SAYS[crop.stage]}
        {!ready && ` Encore ${days(crop.left)} sans rien faire, moins si on arrose.`}
      </p>
      <p className="text-sm text-muted">Semé par {crop.mine ? "toi" : crop.by}.</p>
      {ready ? <Button onClick={() => onDo(`cueillir:${bed}`)}>Cueillir {the}</Button> : crop.dry ? <Button onClick={() => onDo(`arroser:${bed}`)}>Arroser {the}</Button> : <p>Déjà arrosé aujourd&apos;hui.</p>}
      {crop.mine && (
        <ConfirmDeleteButton
          quiet
          triggerLabel="Retirer ce que j'ai semé"
          question={`Retirer ${the} ? Le carré sera libre pour autre chose.`}
          confirmLabel="Libérer le carré"
          keepLabel="Laisser pousser"
          pendingLabel="Un instant…"
          onConfirm={async () => {
            try {
              await gardenAction(bed, "retirer");
              await reloadVillage();
            } catch {
              toast(FAILED);
            }
          }}
        />
      )}
    </div>
  );
}

/** « Lou, Nora et Sam ». */
const all = (names: string[]) => new Intl.ListFormat("fr", { type: "conjunction" }).format(names);
export function PotBody({ commons: { soup } }: { commons: Commons }) {
  const left = SOUP - soup.inside.length;
  const count = (k: KindKey) => soup.inside.filter((i) => i === k).length;
  return (
    <div className="flex flex-col gap-3 overflow-y-auto px-5 pt-4 pb-6">
      <h2 className="pr-12 font-display text-xl font-extrabold">La marmite de la paillote</h2>
      {soup.ready && (
        <>
          <p className="text-lg font-semibold">{nameOfSoup(soup.ready.kinds)}</p>
          <p>
            Elle est chaude jusqu&apos;à demain au plus tard, et chacun peut en prendre un bol, sous la paillote ou au coin du feu. {soup.ready.by.length > 0 && `Merci à ${all(soup.ready.by)}.`}
          </p>
        </>
      )}
      {soup.inside.length > 0 ? (
        <>
          <p>{soup.ready ? "Déjà de côté pour la prochaine :" : "Dedans, pour l'instant :"}</p>
          <ul className="flex flex-wrap gap-2">
            {[...new Set(soup.inside)].map((k) => (
              <li key={k} className="vg-pick" data-kind={k}>
                {KINDS[k].n}
                {count(k) > 1 && ` × ${count(k)}`}
              </li>
            ))}
          </ul>
        </>
      ) : (
        !soup.ready && <p>Elle attend les premiers légumes du potager, juste à côté.</p>
      )}
      <p className="text-sm text-muted">
        {soup.ready ? "La prochaine soupe" : "La soupe"} se fera avec {left > 1 ? `encore ${left} paniers` : "encore un panier"}, cueillis par n&apos;importe qui.
      </p>
    </div>
  );
}
