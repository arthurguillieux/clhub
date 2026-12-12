"use client";

import { useActionState, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Input, Label, Textarea } from "@/core/ui/components/Field";
import { announceAction, type AnnounceState } from "../annonce/actions";
import { pill } from "../annonce/AnnounceForm";

/**
 * A notification alone (the home page and the phone): a few words, to the whole club or to the members
 * ticked, a test to oneself first. Apart from the announcement, so a mail's text is never in the way.
 */
export function NotifForm({ members }: { members: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<AnnounceState, FormData>(announceAction, { status: "idle" });
  const [text, setText] = useState("");
  const [path, setPath] = useState("");
  const [to, setTo] = useState<"all" | "some">("some");
  const [chosen, setChosen] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const count = to === "some" ? chosen.length : members.length;

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-2">
      <form action={action} className="flex flex-col gap-5">
        <input type="hidden" name="channel" value="notif" />

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="body">Le message</Label>
          <Textarea id="body" name="body" required maxLength={240} rows={3} value={text} onChange={(e) => setText(e.target.value)} />
          <p className="text-xs text-muted">{text.length}/240 caractères.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="path">Lien vers la page (facultatif)</Label>
          <Input id="path" name="path" maxLength={200} placeholder="/jeux/arene" value={path} onChange={(e) => setPath(e.target.value)} />
          <p className="text-xs text-muted">Où mène un appui sur la notification.</p>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-ink">À qui</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            <label className={pill(to === "some")}>
              <input type="radio" name="to" value="some" checked={to === "some"} onChange={() => setTo("some")} className="sr-only" />
              Certains membres
            </label>
            <label className={pill(to === "all")}>
              <input type="radio" name="to" value="all" checked={to === "all"} onChange={() => setTo("all")} className="sr-only" />
              Tout le club
            </label>
          </div>
          {to === "some" && (
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 rounded-xl border border-line p-3 sm:grid-cols-3">
              {members.map((m) => (
                <label key={m.id} className="flex min-h-9 items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    name="member"
                    value={m.id}
                    checked={chosen.includes(m.id)}
                    onChange={(e) => setChosen(e.target.checked ? [...chosen, m.id] : chosen.filter((id) => id !== m.id))}
                    className="h-4 w-4 accent-primary"
                  />
                  {m.name}
                </label>
              ))}
            </div>
          )}
        </fieldset>

        {state.status === "error" && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {state.message}
          </p>
        )}
        {state.status === "tested" && <p className="text-sm text-primary">Essai envoyé à toi, en notification. Regarde ton accueil et ton téléphone.</p>}
        {state.status === "started" && (
          <p className="text-sm text-primary">
            Notification envoyée à {state.recipients} membre{state.recipients > 1 ? "s" : ""}. Une notification sur l&apos;accueil te dira quand c&apos;est fini.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" name="mode" value="test" variant="ghost" disabled={pending}>
            {pending && !confirming ? "Envoi…" : "M'envoyer un essai"}
          </Button>
          {!confirming ? (
            <Button type="button" variant="accent" disabled={pending || count === 0 || !text.trim() || state.status === "started"} onClick={() => setConfirming(true)}>
              {count === 1 ? "Notifier 1 membre" : `Notifier ${count} membres`}
            </Button>
          ) : (
            <span role="group" aria-label="Confirmer l'envoi" className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">Notifier {count} membre{count > 1 ? "s" : ""} ? On ne pourra pas le rattraper.</span>
              <Button type="submit" name="mode" value="all" variant="accent" disabled={pending}>
                {pending ? "Envoi en cours…" : "Envoyer la notification"}
              </Button>
              <Button type="button" variant="ghost" autoFocus disabled={pending} onClick={() => setConfirming(false)}>
                Pas maintenant
              </Button>
            </span>
          )}
        </div>
      </form>

      <div className="flex flex-col gap-4">
        <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Aperçu</p>
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-3 text-sm">
          <span aria-hidden="true" className="text-lg">
            📣
          </span>
          <span className="min-w-0">
            <b className="block text-ink">LE CLHUB</b>
            <span className="text-ink/90">{text.replace(/\s+/g, " ").trim() || "…"}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
