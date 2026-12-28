"use client";

import { useCallback, useEffect, useState, useTransition, type RefObject } from "react";
import { Button } from "@/core/ui/components/Button";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { toast } from "@/core/ui/components/Toaster";
import { answerBottleAction, fishBottleAction, readAnswersAction, rewriteBottleAction, takeBottleAction, throwBottleAction } from "../actions";
import type { Bottles, FoundBottle, MyBottle } from "../data/bottles";
import type { loadEngine } from "./store";

type Engine = Awaited<ReturnType<typeof loadEngine>>;

const MAX = 300;

/** Mine, those I have found, and whether one is still waiting for me: it can then be seen on the pond. */
export function useBottles(near: boolean, engine: RefObject<Engine | null>) {
  const [bottles, setBottles] = useState<Bottles | null>(null);
  const reload = useCallback(
    () =>
      // Read on its own: an action would keep the next ones waiting behind it, getting off the train included.
      fetch("/api/village/bouteilles").then(
        async (r) => {
          if (!r.ok) return;
          const b = (await r.json()) as Bottles;
          setBottles(b);
          engine.current?.bottles(b.waiting);
        },
        () => {}, // without the network, those of a moment ago stay
      ),
    [engine],
  );
  useEffect(() => {
    if (near) void reload();
  }, [near, reload]);
  const fish = useCallback(async () => {
    const id = await fishBottleAction().catch(() => null);
    await reload();
    return id;
  }, [reload]);
  return { bottles, reload, fish };
}

function Words({ id, label, text, setText }: { id: string; label: string; text: string; setText: (t: string) => void }) {
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={4} maxLength={MAX} required value={text} onChange={(e) => setText(e.target.value)} />
    </>
  );
}
function Signed({ signed, setSigned }: { signed: boolean; setSigned: (s: boolean) => void }) {
  return (
    <label className="vg-sign">
      <input type="checkbox" checked={signed} onChange={(e) => setSigned(e.target.checked)} />
      Signer de mon prénom
    </label>
  );
}

function Throw({ onDone, onCancel }: { onDone: () => Promise<void>; onCancel: () => void }) {
  const [text, setText] = useState("");
  const [signed, setSigned] = useState(true);
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const done = await throwBottleAction(text, signed).catch(() => "no" as const);
          if (done === "full") return toast("Cinq de tes bouteilles flottent déjà. Reprends-en une pour en jeter une autre.");
          if (done !== "thrown") return toast("La bouteille n'a pas pu être jetée. Réessaie.");
          toast("🍾 Plouf ! Elle est partie.");
          await onDone();
        });
      }}
    >
      <Words id="vg-bottle" label="Ton mot, pour qui le trouvera" text={text} setText={setText} />
      <Signed signed={signed} setSigned={setSigned} />
      <p className="vg-small">{signed ? "Ceux qui la repêchent verront ton prénom." : "Ceux qui la repêchent ne sauront pas de qui elle vient."}</p>
      <span className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending || !text.trim()}>
          {pending ? "Elle s'envole…" : "Jeter la bouteille à l'eau"}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Annuler
        </Button>
      </span>
    </form>
  );
}

function Mine({ bottle, onChanged }: { bottle: MyBottle; onChanged: () => Promise<void> }) {
  const [text, setText] = useState<string | null>(null);
  const [signed, setSigned] = useState(bottle.signed);
  const [pending, start] = useTransition();
  if (text !== null)
    return (
      <li>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              if (!(await rewriteBottleAction(bottle.id, text, signed).catch(() => false))) return toast("Ton mot n'a pas pu être enregistré. Réessaie.");
              setText(null);
              await onChanged();
            });
          }}
        >
          <Words id={`vg-bottle-${bottle.id}`} label="Ton mot" text={text} setText={setText} />
          <Signed signed={signed} setSigned={setSigned} />
          <span className="flex flex-wrap gap-2">
            <Button type="submit" disabled={pending || !text.trim()}>
              Enregistrer le mot
            </Button>
            <Button variant="ghost" onClick={() => setText(null)}>
              Annuler
            </Button>
          </span>
        </form>
      </li>
    );
  return (
    <li>
      <blockquote>{bottle.text}</blockquote>
      {bottle.replies.map((r, i) => (
        <p key={i} className="vg-reply">
          <b>{r.by}</b> {r.text}
        </p>
      ))}
      <p className="vg-small">
        {bottle.signed ? "Signée." : "Sans ton prénom."} {bottle.replies.length ? "" : bottle.found ? "Quelqu'un l'a repêchée et lue." : "Elle flotte encore, personne ne l'a repêchée."}
      </p>
      <span className="flex flex-wrap items-center gap-2">
        <Button
          variant="ghost"
          onClick={() => {
            setSigned(bottle.signed);
            setText(bottle.text);
          }}
        >
          Modifier le mot
        </Button>
        <ConfirmDeleteButton
          quiet
          question="Reprendre cette bouteille ? Les réponses s'en vont avec elle."
          confirmLabel="Reprendre la bouteille"
          triggerLabel="Reprendre"
          pendingLabel="On la reprend…"
          onConfirm={async () => {
            if (!(await takeBottleAction(bottle.id).catch(() => false))) return toast("La bouteille n'a pas pu être reprise. Réessaie.");
            await onChanged();
          }}
        />
      </span>
    </li>
  );
}

/** What was written in one I have found, and what I say to it. */
function Found({ bottle, onChanged }: { bottle: FoundBottle; onChanged: () => Promise<void> }) {
  const [text, setText] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const send = (words: string) =>
    start(async () => {
      if (!(await answerBottleAction(bottle.id, words).catch(() => false))) return toast("Ta réponse n'a pas pu être enregistrée. Réessaie.");
      setText(null);
      await onChanged();
    });
  return (
    <>
      <blockquote>{bottle.text}</blockquote>
      <p className="vg-small">{bottle.by ? `De ${bottle.by}.` : "Aucune signature."}</p>
      {text !== null ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
        >
          <Words id={`vg-reply-${bottle.id}`} label="Ta réponse" text={text} setText={setText} />
          <p className="vg-small">La personne qui a jeté la bouteille la recevra, avec ton prénom.</p>
          <span className="flex flex-wrap gap-2">
            <Button type="submit" disabled={pending || !text.trim()}>
              {pending ? "On la glisse dedans…" : "Envoyer ma réponse"}
            </Button>
            <Button variant="ghost" onClick={() => setText(null)}>
              Annuler
            </Button>
          </span>
        </form>
      ) : bottle.reply ? (
        <>
          <p className="vg-reply">
            <b>Ta réponse</b> {bottle.reply}
          </p>
          <span className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => setText(bottle.reply)}>
              Modifier ma réponse
            </Button>
            <Button variant="ghost" disabled={pending} onClick={() => send("")}>
              Retirer ma réponse
            </Button>
          </span>
        </>
      ) : (
        <Button variant="ghost" onClick={() => setText("")}>
          Répondre
        </Button>
      )}
      {bottle.removable && (
        <ConfirmDeleteButton
          quiet
          question="Retirer cette bouteille de la mare, pour tout le monde ?"
          confirmLabel="Retirer la bouteille"
          triggerLabel="Retirer de la mare"
          pendingLabel="On la retire…"
          onConfirm={async () => {
            if (!(await takeBottleAction(bottle.id).catch(() => false))) return toast("La bouteille n'a pas pu être retirée. Réessaie.");
            await onChanged();
          }}
        />
      )}
    </>
  );
}

/** At the end of my line. */
export function BottleBody({ bottle, onChanged, onClose }: { bottle?: FoundBottle; onChanged: () => Promise<void>; onClose: () => void }) {
  return (
    <div className="vg-bottle">
      <h2>Un mot dans la bouteille</h2>
      {bottle ? <Found bottle={bottle} onChanged={onChanged} /> : <p>L&apos;encre a coulé, on ne lit plus rien.</p>}
      <Button onClick={onClose}>Remettre la bouteille à l&apos;eau</Button>
      <p className="vg-small">Elle ira vers quelqu&apos;un d&apos;autre. Toi, tu la retrouveras parmi tes bouteilles, au ponton.</p>
    </div>
  );
}

/** On the jetty: all that has to do with bottles. */
export function BottlesBody({ bottles, onChanged }: { bottles: Bottles | null; onChanged: () => Promise<void> }) {
  const [writing, setWriting] = useState(false);
  useEffect(() => void readAnswersAction().catch(() => {}), []);
  return (
    <div className="vg-bottle">
      <h2>Les bouteilles à la mer</h2>
      {writing ? (
        <Throw
          onCancel={() => setWriting(false)}
          onDone={async () => {
            setWriting(false);
            await onChanged();
          }}
        />
      ) : (
        <>
          <p>Glisse un mot dans une bouteille et jette-la dans la mare. En pêchant depuis le ponton, les autres la trouveront un jour, et pourront te répondre.</p>
          <Button onClick={() => setWriting(true)}>Écrire un mot</Button>
        </>
      )}
      {!!bottles?.mine.length && (
        <section>
          <h3>Celles que j&apos;ai jetées</h3>
          <ul>
            {bottles.mine.map((b) => (
              <Mine key={b.id} bottle={b} onChanged={onChanged} />
            ))}
          </ul>
        </section>
      )}
      {!!bottles?.found.length && (
        <section>
          <h3>Celles que j&apos;ai repêchées</h3>
          <ul>
            {bottles.found.map((b) => (
              <li key={b.id}>
                <Found bottle={b} onChanged={onChanged} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
