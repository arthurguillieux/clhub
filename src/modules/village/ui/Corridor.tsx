"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { PhotoInput } from "@/core/ui/components/PhotoInput";
import { toast } from "@/core/ui/components/Toaster";
import { clearVeilAction, putUnderVeilAction, suggestMomentAction, takeDownWomanAction, unsuggestMomentAction } from "../actions";
import type { Corridor, Portrait } from "../data/corridor";
import { FIRST_NAME_MAX, IDEAS_EACH, LAST, MOMENT_MAX, NAME_MAX, pictureOf, SUGGESTED, TEXT_MAX, VEILED, WORDS_MAX, YEAR, type Moment, type Picture } from "../domain/pictures";
import type { loadEngine } from "./store";

type Engine = Awaited<ReturnType<typeof loadEngine>>;
const FIELD = "mt-1 min-h-11 w-full rounded-xl border border-line bg-surface-raised px-3 text-base text-ink placeholder:text-muted";
const LOST = "L'envoi n'est pas passé. Réessaie.";

/** What hangs in the corridor of the wing of Sekhmet, asked for on the way there. */
export function useCorridor(near: boolean) {
  const [corridor, setCorridor] = useState<Corridor | null>(null);
  const reload = useCallback(
    () =>
      fetch("/api/village/aile", { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<Corridor>) : Promise.reject(new Error(String(r.status)))))
        .then(setCorridor),
    [],
  );
  useEffect(() => {
    if (near) reload().catch(() => {}); // without the network, the walls stay as they were
  }, [near, reload]);
  return { corridor, reload };
}
/** A photo and what goes with it; what went wrong, or null. */
const send = (form: FormData): Promise<string | null> =>
  fetch("/api/village/aile", { method: "POST", body: form })
    .then((r) => r.json() as Promise<{ ok?: true; error?: string }>)
    .then((a) => (a.ok ? null : (a.error ?? LOST)))
    .catch(() => LOST);

interface Props {
  corridor: Corridor | null;
  engine: React.RefObject<Engine | null>;
  onChanged: () => Promise<void>;
}
/** In front of a picture and what it tells; of a veil; of the last frame. */
export function PictureBody({ id, ...props }: Props & { id: string }) {
  const veil = VEILED.findIndex((v) => v.id === id),
    p = props.corridor?.unveiled[veil] ?? pictureOf(id);
  if (!p) return null;
  if (id === LAST.id) return <LastBody {...props} />;
  return (
    <div className="min-h-0 overflow-y-auto px-5 pt-14 pb-7 md:px-8">
      <Framed src={p.src} />
      <Plate picture={p} />
      <p className="mx-auto mt-4 max-w-[44ch] text-base leading-relaxed">{p.text}</p>
      {!p.src && props.corridor && (props.corridor.iChoose ? <Choose key={veil} place={veil + 1} {...props} corridor={props.corridor} /> : props.corridor.woman && <Suggest {...props} corridor={props.corridor} />)}
    </div>
  );
}
const Framed = ({ src, alt = "" }: { src?: string; alt?: string }) => (
  <span className="vg-work mx-auto block w-fit">
    {/* eslint-disable-next-line @next/next/no-img-element -- a picture of the village, already at its size */}
    {src ? <img src={src} alt={alt} className="block h-auto max-h-[46dvh] w-auto max-w-full" /> : <span role="img" aria-label="Un voile de velours violet" className="vg-veil" />}
  </span>
);
const Plate = ({ picture: p }: { picture: Pick<Picture, "name" | "when"> }) => (
  <div className="vg-cartel mx-auto mt-6">
    <h2 className="font-display text-xl font-extrabold break-words">{p.name}</h2>
    {p.when && <p>{p.when}</p>}
  </div>
);

// ───────── The last frame: the women of our lives ─────────

function LastBody({ corridor, engine, onChanged }: Props) {
  const all = corridor?.portraits ?? [];
  const [shown, setShown] = useState(() => engine.current?.shownWoman() ?? null);
  const [form, setForm] = useState<"new" | "mine" | null>(null);
  const p = all.find((q) => q.id === shown) ?? all[0];
  const mine = all.find((q) => q.mine);
  const show = (id: string) => {
    setShown(id);
    setForm(null);
    engine.current?.showWoman(id);
  };
  return (
    <div className="min-h-0 overflow-y-auto px-5 pt-14 pb-7 md:px-8">
      <Framed src={p && `/api/village/aile/${p.id}`} alt={p ? `Portrait de ${p.name}` : ""} />
      <Plate picture={p ? { name: p.name, when: `Accroché par ${p.mine ? "toi" : p.by}` } : LAST} />
      {p ? p.words && <p className="mx-auto mt-4 max-w-[44ch] text-center text-base leading-relaxed break-words">{p.words}</p> : <p className="mx-auto mt-4 max-w-[44ch] text-base leading-relaxed">{LAST.text}</p>}
      {p?.removable && form === null && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {p.mine && (
            <Button variant="ghost" onClick={() => setForm("mine")}>
              Modifier
            </Button>
          )}
          <ConfirmDeleteButton
            quiet
            question="Décrocher ce portrait ? La photo et les mots s'en vont."
            confirmLabel="Décrocher le portrait"
            triggerLabel="Décrocher"
            pendingLabel="On décroche…"
            onConfirm={async () => {
              if (!(await takeDownWomanAction(p.id).catch(() => false))) return toast("Le portrait n'a pas pu être décroché. Réessaie.");
              await onChanged();
            }}
          />
        </div>
      )}
      {all.length > 1 && (
        <ul className="mt-5 flex flex-wrap justify-center gap-3" aria-label="Tous les portraits">
          {all.map((q) => (
            <li key={q.id}>
              <button type="button" onClick={() => show(q.id)} aria-pressed={q.id === p?.id} className="vg-oval">
                {/* eslint-disable-next-line @next/next/no-img-element -- a member-only picture, already sized */}
                <img src={`/api/village/aile/${q.id}?mini`} alt="" />
                <span>{q.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {corridor?.woman && !mine && form === null && (
        <p className="mt-6 text-center">
          <Button onClick={() => setForm("new")}>Accrocher le portrait d&apos;une femme de ma vie</Button>
        </p>
      )}
      {form && (
        <PortraitForm
          mine={form === "mine" ? mine : undefined}
          onCancel={() => setForm(null)}
          onHung={async () => {
            await onChanged();
            setForm(null);
          }}
        />
      )}
    </div>
  );
}
function PortraitForm({ mine, onCancel, onHung }: { mine?: Portrait; onCancel: () => void; onHung: () => Promise<void> }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      data-keep=""
      className="mt-6 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setError(null);
        start(async () => {
          const wrong = await send(form);
          if (wrong) return setError(wrong);
          await onHung();
        });
      }}
    >
      <PhotoInput name="photo" required={!mine} label={mine ? "Changer la photo" : undefined} />
      <label className="block text-sm font-semibold">
        Son prénom
        <input name="name" required maxLength={FIRST_NAME_MAX} defaultValue={mine?.name} autoComplete="off" className={FIELD} />
      </label>
      <label className="block text-sm font-semibold">
        Quelques mots <span className="font-normal text-muted">(si tu veux)</span>
        <textarea name="words" rows={3} maxLength={WORDS_MAX} defaultValue={mine?.words} placeholder="Qui elle est pour toi, ce qu'elle t'a appris…" className={`${FIELD} py-2`} />
      </label>
      <p className="text-xs text-muted">Tous les membres du club la verront, et personne d&apos;autre. Si tu peux, demande-lui avant.</p>
      <Wrong>{error}</Wrong>
      <span className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {mine ? "Enregistrer" : pending ? "On accroche…" : "Accrocher son portrait"}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Annuler
        </Button>
      </span>
    </form>
  );
}
const Wrong = ({ children }: { children: string | null }) =>
  children && (
    <p role="alert" className="text-sm font-semibold">
      {children}
    </p>
  );

// ───────── The 8th of March ─────────

/** A woman or an event, when it was, and why. */
function MomentForm({ moment, label, onSave, onCancel }: { moment?: Moment; label: string; onSave: (m: Moment) => Promise<boolean>; onCancel?: () => void }) {
  const [pending, start] = useTransition();
  return (
    <form
      data-keep=""
      className="mt-4 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget,
          f = new FormData(form);
        start(async () => {
          if (await onSave({ name: String(f.get("name")), when: String(f.get("when")), text: String(f.get("text")) })) form.reset();
        });
      }}
    >
      <label className="block text-sm font-semibold">
        La femme ou l&apos;évènement
        <input name="name" required maxLength={NAME_MAX} defaultValue={moment?.name} autoComplete="off" className={FIELD} />
      </label>
      <label className="block text-sm font-semibold">
        Quand ? <span className="font-normal text-muted">(si tu sais)</span>
        <input name="when" maxLength={MOMENT_MAX} defaultValue={moment?.when} autoComplete="off" className={FIELD} />
      </label>
      <label className="block text-sm font-semibold">
        En quelques phrases
        <textarea name="text" rows={4} maxLength={TEXT_MAX} defaultValue={moment?.text} className={`${FIELD} py-2`} />
      </label>
      <span className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {label}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Annuler
          </Button>
        )}
      </span>
    </form>
  );
}
const Told = ({ moment: m, by }: { moment: Moment; by?: string }) => (
  <>
    <p className="font-semibold break-words">
      {m.name}
      {m.when && <span className="font-normal text-muted"> · {m.when}</span>}
    </p>
    {m.text && <p className="mt-1 text-[15px] leading-relaxed break-words">{m.text}</p>}
    {by && <p className="mt-1 text-xs text-muted">Proposé par {by}</p>}
  </>
);

type Known = Omit<Props, "corridor"> & { corridor: Corridor };
/** A woman of the club suggests what she would like to see there. */
function Suggest({ corridor, onChanged }: Known) {
  const [editing, setEditing] = useState<string | null>(null);
  const { ideas, chooser } = corridor;
  const save = async (m: Moment, id?: string) => {
    const done = await suggestMomentAction(m, id).catch(() => "no" as const);
    if (done !== "ok") return toast(done === "full" ? `Tu en as déjà proposé ${IDEAS_EACH}. Retires-en un pour en proposer un autre.` : "Ça n'a pas pu être enregistré. Réessaie."), false;
    await onChanged();
    setEditing(null);
    return true;
  };
  return (
    <section className="mt-7 border-t border-line pt-5">
      <h3 className="font-display text-lg font-extrabold">Quel moment féministe t&apos;a le plus marquée ?</h3>
      <p className="mt-1 text-sm text-muted">
        Une femme ou un évènement, d&apos;hier ou de cette année. {chooser ? `Seule ${chooser} lira ta proposition, et choisira` : "On choisira"} les deux tableaux du 8 mars {YEAR}.
      </p>
      {ideas.length > 0 && (
        <ul className="mt-3 divide-y divide-line-soft">
          {ideas.map((i) => (
            <li key={i.id} className="py-3">
              {editing === i.id ? (
                <MomentForm moment={i} label="Enregistrer" onSave={(m) => save(m, i.id)} onCancel={() => setEditing(null)} />
              ) : (
                <>
                  <Told moment={i} />
                  <span className="mt-1 flex flex-wrap items-center gap-2">
                    <Button variant="ghost" onClick={() => setEditing(i.id)}>
                      Modifier
                    </Button>
                    <ConfirmDeleteButton
                      quiet
                      question="Retirer cette proposition ?"
                      confirmLabel="Retirer la proposition"
                      triggerLabel="Retirer"
                      pendingLabel="On retire…"
                      onConfirm={async () => {
                        await unsuggestMomentAction(i.id);
                        await onChanged();
                      }}
                    />
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {editing === null && ideas.length < IDEAS_EACH && <MomentForm label="Proposer ce moment" onSave={(m) => save(m)} />}
    </section>
  );
}

/** Whoever chooses: what waits under this veil, its picture, and what the others suggested. */
function Choose({ place, corridor, onChanged }: Known & { place: number }) {
  const [writing, setWriting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const now = corridor.under[place - 1],
    other = corridor.under[2 - place];
  const put = async (m: Moment, keep: boolean) => {
    if (!(await putUnderVeilAction(place, { name: m.name, when: m.when, text: m.text }, keep).catch(() => false))) return toast("Ça n'a pas pu être enregistré. Réessaie."), false;
    await onChanged();
    setWriting(false);
    return true;
  };
  if (now)
    return (
      <section className="mt-7 border-t border-line pt-5">
        <h3 className="font-display text-lg font-extrabold">Sous ce voile</h3>
        <p className="mt-1 mb-4 text-sm text-muted">{now.src ? `Tout est prêt : le voile se lèvera tout seul le 8 mars ${YEAR}. D'ici là, il n'y a que toi qui le vois.` : "Il manque son image : sans elle, le voile ne se lèvera pas."}</p>
        {now.src && <Framed src={now.src} alt={now.name} />}
        {writing ? (
          <MomentForm moment={now} label="Enregistrer" onSave={(m) => put(m, true)} onCancel={() => setWriting(false)} />
        ) : (
          <div className={now.src ? "mt-5" : ""}>
            <Told moment={now} />
            <span className="mt-2 flex flex-wrap items-center gap-2">
              <Button variant="ghost" onClick={() => setWriting(true)}>
                Modifier le texte
              </Button>
              <ConfirmDeleteButton
                quiet
                question="Le retirer de sous ce voile ? Son image s'en va aussi."
                confirmLabel="Le retirer"
                triggerLabel="En choisir un autre"
                pendingLabel="On retire…"
                onConfirm={async () => {
                  await clearVeilAction(place);
                  await onChanged();
                }}
              />
            </span>
          </div>
        )}
        <form
          key={now.src}
          data-keep=""
          className="mt-5 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            form.set("place", String(place));
            setError(null);
            start(async () => {
              const wrong = await send(form);
              if (wrong) return setError(wrong);
              await onChanged();
            });
          }}
        >
          <PhotoInput name="photo" required label={now.src ? "Choisir une autre image" : "Choisir une image"} />
          <p className="text-xs text-muted">En largeur de préférence : le cadre est en 4/3.</p>
          <Wrong>{error}</Wrong>
          <Button type="submit" disabled={pending}>
            {pending ? "On l'installe…" : "Mettre cette image sous le voile"}
          </Button>
        </form>
      </section>
    );
  const list = (all: (Moment & { by?: string; id?: string })[]) => (
    <ul className="divide-y divide-line-soft">
      {all.map((m) => (
        <li key={m.id ?? m.name} className="py-3">
          <Told moment={m} by={m.by} />
          <span className="mt-2 block">{other?.name === m.name ? <span className="text-sm text-muted">Déjà sous l&apos;autre voile</span> : <Button variant="ghost" disabled={pending} onClick={() => start(async () => void (await put(m, false)))}>Le mettre sous ce voile</Button>}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <section className="mt-7 border-t border-line pt-5">
      <h3 className="font-display text-lg font-extrabold">Que mettre sous ce voile ?</h3>
      <p className="mt-1 text-sm text-muted">C&apos;est toi qui choisis. Personne d&apos;autre ne le saura avant le 8 mars.</p>
      <h4 className="mt-5 font-semibold">Les propositions du club</h4>
      {corridor.ideas.length ? list(corridor.ideas) : <p className="mt-1 text-sm text-muted">Pas encore de proposition. Le 20 février, un message le demandera aux femmes du club.</p>}
      <h4 className="mt-5 font-semibold">Quelques idées de plus</h4>
      {list(SUGGESTED)}
      <h4 className="mt-5 font-semibold">Ou le tien</h4>
      <MomentForm label="Le mettre sous ce voile" onSave={(m) => put(m, false)} />
    </section>
  );
}
