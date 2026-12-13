"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Card } from "@/core/ui/components/Card";
import { Input, Select } from "@/core/ui/components/Field";
import type { EditionView } from "@/modules/nouvel-an/data";
import { TEMPLATE_TASKS } from "@/modules/nouvel-an/domain/template";
import { Window } from "../Window";
import { Avatar, dayTone, tone } from "../fete";
import { Choice, Remove } from "../kit";
import { More, Opener, Pill, Suggestions, field, rows, type P } from "./bits";

type Task = EditionView["tasks"][number];
const STATUS = [
  { id: "todo", label: "À faire" },
  { id: "doing", label: "En cours" },
  { id: "done", label: "Fait" },
] as const;

/** Who does what: the round says where it stands, the line opens the mission. */
export function Tasks({ view, run, pending }: P) {
  const [opened, setOpened] = useState<string | null>(null);
  const poles = [...new Set(view.tasks.map((t) => t.pole))];
  const name = new Map(view.guests.map((g) => [g.id, g.name]));
  const task = view.tasks.find((t) => t.id === opened);
  return (
    <section className="flex flex-col gap-2.5">
      <p className="text-center text-sm text-muted">{view.tasks.length ? "Touche le rond pour dire où ça en est" : "Rien à faire pour l'instant. Les invités peuvent prendre les missions que tu ajoutes."}</p>
      {poles.map((p, n) => (
        <div key={p} className="flex flex-col gap-1.5" style={tone(dayTone(n))}>
          <h2 className="px-1 text-sm font-extrabold text-(--c)">{p}</h2>
          <Card className={rows}>
            <ul className="divide-y divide-line-soft">
              {view.tasks
                .filter((t) => t.pole === p)
                .map((t) => {
                  const at = STATUS.findIndex((x) => x.id === t.status);
                  const now = STATUS[at]!; // the three there are
                  const next = STATUS[(at + 1) % STATUS.length]!;
                  return (
                    <li key={t.id} className="flex items-center gap-1 pl-1.5">
                      <button type="button" disabled={pending} data-step={t.status} aria-label={`${t.title} : ${now.label.toLowerCase()}. Passer à « ${next.label} »`} onClick={() => void run({ type: "taskStatus", taskId: t.id, status: next.id })} className="fete-step" />
                      <button type="button" aria-haspopup="dialog" onClick={() => setOpened(t.id)} className="fete-item pl-1!">
                        <span className="min-w-0 flex-1">
                          <span className={`block text-[0.92rem] leading-snug font-bold ${t.status === "done" ? "text-muted line-through" : "text-ink"}`}>{t.title}</span>
                          <span className="block truncate text-xs text-muted">{[now.label.toLowerCase(), t.due].filter(Boolean).join(" · ")}</span>
                        </span>
                        {t.guestIds.length ? (
                          <span className="fete-crew flex-none">
                            <span className="sr-only">{t.guestIds.map((id) => name.get(id)).join(", ")}</span>
                            {t.guestIds.slice(0, 4).map((id) => (
                              <Avatar key={id} name={name.get(id) ?? "?"} />
                            ))}
                          </span>
                        ) : (
                          t.status !== "done" && <Pill>personne</Pill>
                        )}
                      </button>
                    </li>
                  );
                })}
            </ul>
          </Card>
        </div>
      ))}
      <Opener look="solid" icon="🎯" title="＋ Une mission">
        <NewTask view={view} run={run} pending={pending} poles={poles} />
      </Opener>
      {task && (
        <Window key={task.id} title={task.title} icon="🎯" onClose={() => setOpened(null)}>
          <TaskSheet view={view} run={run} pending={pending} task={task} poles={poles} />
        </Window>
      )}
    </section>
  );
}

function NewTask({ view, run, pending, poles }: P & { poles: string[] }) {
  const [pole, setPole] = useState(poles[0] ?? "Coordination");
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  return (
    <>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run({ type: "task", id: null, pole, title, due, status: "todo", note: "" }, "Mission ajoutée")) {
            setTitle("");
            setDue("");
          }
        }}
      >
        <label className={field}>
          Quoi&nbsp;?
          <Input aria-label="Nouvelle mission" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="S'occuper de la playlist" maxLength={200} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <PolePicker label="Pôle de la mission" poles={poles} value={pole} onChange={setPole} />
          <label className={field}>
            Pour quand&nbsp;?
            <Input aria-label="Échéance" value={due} onChange={(e) => setDue(e.target.value)} placeholder="Avant le 28" maxLength={60} />
          </label>
        </div>
        <Button type="submit" disabled={pending || !title.trim() || !pole.trim()}>
          Ajouter la mission
        </Button>
      </form>
      <Suggestions
        title="Missions toutes prêtes"
        pending={pending}
        items={TEMPLATE_TASKS.filter((t) => !view.tasks.some((x) => x.title === t.title)).map((t) => ({ key: t.title, label: t.title, hint: t.pole }))}
        onAdd={(key) => void run({ type: "suggestTask", title: key }, "Mission ajoutée")}
      />
    </>
  );
}

/** A pole among those there are, or a new one to name. */
function PolePicker({ label, poles, value, onChange }: { label: string; poles: string[]; value: string; onChange: (v: string) => void }) {
  const [fresh, setFresh] = useState(poles.length === 0);
  const known = poles.includes(value) || !value ? poles : [value, ...poles];
  return (
    <label className={field}>
      Pôle
      {fresh ? (
        <Input aria-label={`${label} : nouveau`} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Nom du pôle" maxLength={60} />
      ) : (
        <Select
          aria-label={label}
          value={value}
          onChange={(e) => {
            const create = e.target.value === "+";
            setFresh(create);
            onChange(create ? "" : e.target.value);
          }}
        >
          {known.map((p) => (
            <option key={p}>{p}</option>
          ))}
          <option value="+">+ Nouveau pôle</option>
        </Select>
      )}
    </label>
  );
}

function TaskSheet({ view, run, pending, task: t, poles }: P & { task: Task; poles: string[] }) {
  const [f, setF] = useState({ title: t.title, due: t.due, pole: t.pole, menus: t.menus });
  const name = new Map(view.guests.map((g) => [g.id, g.name]));
  const free = view.guests.filter((g) => g.answer !== "no" && !t.guestIds.includes(g.id));
  const changed = f.title !== t.title || f.due !== t.due || f.pole !== t.pole || f.menus !== t.menus;
  return (
    <div className="flex flex-col gap-4">
      <div className="fete-seg">
        <Choice label={`Avancement : ${t.title}`} value={t.status} disabled={pending} options={[...STATUS]} onChange={(status) => void run({ type: "taskStatus", taskId: t.id, status })} />
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted">Qui s&apos;en charge&nbsp;?</p>
        {t.guestIds.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {t.guestIds.map((id) => (
              <button key={id} type="button" disabled={pending} onClick={() => void run({ type: "takeTask", taskId: t.id, guestId: id, on: false })} aria-label={`Retirer ${name.get(id)} de la mission`} className="inline-flex min-h-10 items-center gap-2 rounded-full border-2 border-(--c) px-3 text-sm font-bold text-ink">
                {name.get(id)} <span aria-hidden="true">×</span>
              </button>
            ))}
          </div>
        )}
        <Select aria-label={`Ajouter quelqu'un : ${t.title}`} value="" disabled={pending} onChange={(e) => e.target.value && void run({ type: "takeTask", taskId: t.id, guestId: e.target.value, on: true })}>
          <option value="">＋ quelqu&apos;un</option>
          {free.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
      </div>
      <More title="✏️ Modifier ou retirer la mission">
        <label className={field}>
          Quoi&nbsp;?
          <Input aria-label="Mission" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={200} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <PolePicker label="Pôle" poles={poles} value={f.pole} onChange={(pole) => setF({ ...f, pole })} />
          <label className={field}>
            Pour quand&nbsp;?
            <Input aria-label="Échéance" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} maxLength={60} />
          </label>
        </div>
        <label className="flex min-h-11 items-center gap-2.5 text-sm text-ink">
          <input type="checkbox" checked={f.menus} onChange={(e) => setF({ ...f, menus: e.target.checked })} className="h-5 w-5!" />
          Ceux qui la prennent remplissent les menus
        </label>
        <Button type="button" disabled={pending || !changed || !f.title.trim() || !f.pole.trim()} onClick={() => void run({ type: "task", id: t.id, ...f, status: t.status, note: t.note }, "Mission enregistrée")}>
          Enregistrer la mission
        </Button>
        <div>
          <Remove label="Retirer la mission" confirmLabel={`Retirer « ${t.title} »`} onConfirm={() => run({ type: "removeTask", id: t.id })} />
        </div>
      </More>
    </div>
  );
}
