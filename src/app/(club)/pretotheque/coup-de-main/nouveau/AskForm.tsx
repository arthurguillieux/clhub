"use client";

import { useActionState, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { FormField, Input, Textarea } from "@/core/ui/components/Field";
import { askForHelpAction, type AskState } from "../actions";

const initial: AskState = { status: "idle" };
const SUGGESTIONS = ["Un diable", "Une remorque", "Des sangles", "Une perceuse", "Une échelle", "Un escabeau", "Une rallonge", "Des tréteaux", "Une scie sauteuse", "Un nettoyeur haute pression"];

export function AskForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(askForHelpAction, initial);
  const [things, setThings] = useState("");
  const [people, setPeople] = useState("");
  const lines = things.split("\n").map((l) => l.trim().toLowerCase());
  const add = (s: string) => setThings((t) => (t.trim() ? `${t.replace(/\s+$/, "")}\n${s}` : s));

  return (
    <form action={action} className="flex flex-col gap-5">
      <FormField label="Pour quoi faire ? *" htmlFor="title">
        <Input id="title" name="title" required maxLength={120} placeholder="Déménagement, refaire la terrasse…" />
      </FormField>
      <div className="flex flex-wrap gap-4">
        <FormField label="Quel jour ? *" htmlFor="startsOn">
          <Input id="startsOn" name="startsOn" type="date" required min={today} className="w-44" />
        </FormField>
        <FormField label="Jusqu'au (si plusieurs jours)" htmlFor="endsOn">
          <Input id="endsOn" name="endsOn" type="date" min={today} className="w-44" />
        </FormField>
      </div>
      <FormField label="Où ? (facultatif)" htmlFor="place">
        <Input id="place" name="place" maxLength={120} placeholder="Chez moi, rue des Lilas" />
      </FormField>

      <fieldset className="flex flex-col gap-2 rounded-card border border-line-soft p-4">
        <legend className="px-1 text-sm font-bold text-ink">Du matériel</legend>
        <label htmlFor="things" className="text-sm text-muted">
          Un objet par ligne.
        </label>
        <Textarea id="things" name="things" rows={5} value={things} onChange={(e) => setThings(e.target.value)} placeholder={"Un diable\nUne remorque\nDes sangles"} />
        <div className="flex flex-wrap gap-1.5" aria-label="Des idées">
          {SUGGESTIONS.filter((s) => !lines.includes(s.toLowerCase())).map((s) => (
            <button key={s} type="button" onClick={() => add(s)} className="min-h-9 rounded-full border border-line px-3 text-xs font-semibold text-ink hover:bg-surface">
              + {s}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-card border border-line-soft p-4">
        <legend className="px-1 text-sm font-bold text-ink">Des bras</legend>
        <FormField label="Combien de personnes ?" htmlFor="peopleNeeded">
          <Input id="peopleNeeded" name="peopleNeeded" type="number" min={1} max={99} inputMode="numeric" value={people} onChange={(e) => setPeople(e.target.value)} className="w-28" placeholder="3" />
        </FormField>
        {Number(people) > 0 && (
          <>
            <FormField label="À quel moment de la journée ?" htmlFor="peopleWhen">
              <Input id="peopleWhen" name="peopleWhen" maxLength={120} placeholder="Dès 9 h, ou l'après-midi" />
            </FormField>
            <FormField label="Pour faire quoi ?" htmlFor="peopleTasks">
              <Textarea id="peopleTasks" name="peopleTasks" rows={2} maxLength={400} placeholder="Porter les cartons, conduire le camion…" />
            </FormField>
          </>
        )}
      </fieldset>

      <FormField label="Un mot de plus (facultatif)" htmlFor="description">
        <Textarea id="description" name="description" rows={2} maxLength={1000} />
      </FormField>

      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending} variant="accent" className="self-start">
        {pending ? "Envoi…" : "Prévenir tout le club"}
      </Button>
    </form>
  );
}
