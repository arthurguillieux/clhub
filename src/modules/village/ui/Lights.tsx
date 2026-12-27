"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { toast } from "@/core/ui/components/Toaster";
import { layLightAction, lightsAction, putOutLightAction, rewriteLightAction } from "../actions";
import type { Light } from "../data/lights";

const MAX = 200;

/** Those that burn on the water, asked for on the way there. */
export function useLights(near: boolean) {
  const [lights, setLights] = useState<Light[] | null>(null);
  const reload = useCallback(() => lightsAction().then(setLights, () => {}), []); // without the network, those of a moment ago stay
  useEffect(() => {
    if (near) void reload();
  }, [near, reload]);
  return { lights, reload };
}
const whose = (l: Light) => (l.mine ? "Ta lumière" : `Une lumière de ${l.by}`);
const forWhom = (l: Light) => (l.forMe ? "Elle est pour toi." : l.to ? `Elle est pour ${l.to.name}.` : l.text === null ? "Elle est pour quelqu'un, et son mot ne regarde que cette personne." : "Elle est pour tout le monde.");

/** All of them, those that are for me first. */
export function LightsBody({ lights, onLight }: { lights: Light[]; onLight: (id: string) => void }) {
  return (
    <div className="vg-lotus">
      <h2>Les lumières de la Source</h2>
      {lights.length === 0 && <p>L&apos;eau est calme, aucune lumière n&apos;y brûle.</p>}
      <ul>
        {[...lights].reverse().sort((a, b) => +b.forMe - +a.forMe).map((l) => (
          <li key={l.id}>
            <button type="button" onClick={() => onLight(l.id)}>
              <b>{whose(l)}</b>
              <span>{l.text || forWhom(l)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** At the edge of the water: a light, for someone or for everybody, and a word if one likes. */
export function LayLightBody({ people, onLaid }: { people: { id: string; name: string }[]; onLaid: () => Promise<void> }) {
  const [to, setTo] = useState("");
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const them = people.find((p) => p.id === to);
  return (
    <form
      className="vg-lotus"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const done = await layLightAction(to || null, text).catch(() => "no" as const);
          if (done === "full") return toast("Cinq de tes lumières brûlent déjà. Reprends-en une pour en déposer une autre.");
          if (done !== "laid") return toast("La lumière n'a pas pu être déposée. Réessaie.");
          await onLaid();
        });
      }}
    >
      <h2>Déposer une lumière</h2>
      <p>Pour quelqu&apos;un qui traverse un moment difficile, ou simplement pour lui faire signe. Elle brûle une semaine sur l&apos;eau.</p>
      <label htmlFor="vg-light-to">Pour qui ?</label>
      <select id="vg-light-to" value={to} onChange={(e) => setTo(e.target.value)}>
        <option value="">Pour tout le monde</option>
        {people.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <label htmlFor="vg-light">
        Un mot <span>(facultatif)</span>
      </label>
      <textarea id="vg-light" rows={3} maxLength={MAX} value={text} onChange={(e) => setText(e.target.value)} />
      <p className="vg-small">{them ? `${them.name} recevra une notification et sera la seule personne à pouvoir lire ton mot.` : "Tous ceux qui passent à la Source pourront lire ton mot."}</p>
      <Button type="submit" disabled={pending}>
        {pending ? "On la dépose…" : "Déposer la lumière sur l'eau"}
      </Button>
    </form>
  );
}

/** One of those on the water. */
export function LightBody({ light, onChanged, onGone }: { light: Light; onChanged: () => Promise<void>; onGone: () => Promise<void> }) {
  const [text, setText] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="vg-lotus">
      <h2>{whose(light)}</h2>
      <p>{forWhom(light)}</p>
      {text === null ? (
        light.text && <blockquote>{light.text}</blockquote>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              if (!(await rewriteLightAction(light.id, text).catch(() => false))) return toast("Ton mot n'a pas pu être enregistré. Réessaie.");
              setText(null);
              await onChanged();
            });
          }}
        >
          <label htmlFor="vg-light-word">Ton mot</label>
          <textarea id="vg-light-word" rows={3} maxLength={MAX} value={text} onChange={(e) => setText(e.target.value)} />
          <span className="flex flex-wrap gap-2">
            <Button type="submit" disabled={pending}>
              Enregistrer le mot
            </Button>
            <Button variant="ghost" onClick={() => setText(null)}>
              Annuler
            </Button>
          </span>
        </form>
      )}
      {light.removable && text === null && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {light.mine && (
            <Button variant="ghost" onClick={() => setText(light.text ?? "")}>
              Modifier le mot
            </Button>
          )}
          <ConfirmDeleteButton
            quiet
            question="Reprendre cette lumière ? Son mot s'en va avec elle."
            confirmLabel="Reprendre la lumière"
            triggerLabel="Reprendre"
            pendingLabel="On la reprend…"
            onConfirm={async () => {
              if (!(await putOutLightAction(light.id).catch(() => false))) return toast("La lumière n'a pas pu être reprise. Réessaie.");
              await onGone();
            }}
          />
        </div>
      )}
    </div>
  );
}
