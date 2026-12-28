"use client";

import { useState } from "react";
import { toast } from "@/core/ui/components/Toaster";
import { Button } from "@/core/ui/components/Button";
import { Card } from "@/core/ui/components/Card";
import { Input, Select } from "@/core/ui/components/Field";
import { euros } from "@/core/money";
import type { EditionView } from "@/modules/nouvel-an/data";
import { forGuest } from "@/modules/nouvel-an/domain/invite";
import { whatsappLink } from "@/modules/nouvel-an/domain/phone";
import { waiting } from "@/modules/nouvel-an/domain/waiting";
import { AddGuests } from "../AddGuests";
import { Follow } from "../Follow";
import { InviteGrid } from "../InviteGrid";
import { Attendance, Bringing } from "../Meals";
import { Window } from "../Window";
import { Avatar, tone } from "../fete";
import { ANSWERS, Choice, DayToggles, Remove, TextButton, dayLabel, type Run } from "../kit";
import { Mails } from "./Mails";
import { More, Opener, Pill, Row, field, first, reachable, rows, s, type Guest, type P } from "./bits";

const GROUPS = [
  { id: "yes", one: "vient", many: "viennent", colour: "var(--primary)" },
  { id: "maybe", one: "peut-être", many: "peut-être", colour: "var(--cat-jeux)" },
  { id: "pending", one: "en attente", many: "en attente", colour: "var(--cat-menage)" },
  { id: "no", one: "vient pas", many: "viennent pas", colour: "var(--muted)" },
] as const;

/** Who comes: what there is to do first, then one line each. */
export function Guests({ view, run, pending }: P) {
  const [only, setOnly] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const [report, setReport] = useState(false);
  /** What was sent, and what wasn't, shows itself right after. */
  const invite = async (guestIds: string[] | null) => {
    if (await run({ type: "invite", guestIds })) setReport(true);
  };
  const w = waiting(view);
  const bosses = view.guests.filter((g) => view.memberIds[g.id] === view.hostMemberId || view.cohosts.some((c) => c.memberId === view.memberIds[g.id]));
  const guest = view.guests.find((g) => g.id === opened);
  const lost = view.guests.filter((g) => g.mailError && !g.openedAt).length;
  const sent = view.guests.filter((g) => g.invited);
  const unfinished = new Set(view.following.flatMap((f) => f.missing)).size;
  const shown = GROUPS.filter((a) => !only || a.id === only).flatMap((a) => view.guests.filter((g) => g.answer === a.id));
  return (
    <section className="flex flex-col gap-2.5">
      {w.toInvite.length > 0 && (
        <Opener icon="✉️" title={`${w.toInvite.length} invitation${s(w.toInvite.length)} à envoyer`} end="Envoyer">
          <p className="text-sm text-muted">Chacun reçoit son lien perso, sans compte à créer&nbsp;:</p>
          <p className="font-semibold text-ink">{w.toInvite.map((g) => g.name).join(", ")}</p>
          {bosses.some((g) => !g.invited) && <p className="text-sm text-muted">Les organisateurs la reçoivent aussi, pour voir ce que les autres voient.</p>}
          <Button type="button" disabled={pending} onClick={() => void invite(null)}>
            Envoyer les invitations ({w.toInvite.length})
          </Button>
          {pending && <p role="status" className="text-center text-sm text-ink">Envoi en cours, une seconde ou deux par personne… Garde la page ouverte.</p>}
        </Opener>
      )}
      {w.byHand.length > 0 && (
        <Opener icon="🔗" title={`${w.byHand.length} lien${s(w.byHand.length)} à envoyer toi-même`} end="Voir" heading="À envoyer toi-même">
          <p className="text-sm text-muted">Sans mail, c&apos;est toi qui envoies le lien.</p>
          {w.byHand.map((g) => (
            <div key={g.id} className="flex flex-col gap-2 border-t border-line-soft pt-3">
              <p className="flex items-center gap-2 font-bold text-ink">
                <Avatar name={g.name} /> {g.name}
              </p>
              <ByHand view={view} run={run} guest={g} />
            </div>
          ))}
        </Opener>
      )}
      {view.guests.length > 1 && (
        <Opener icon="📊" title="Qui a tout rempli ?" end={w.late.length ? `${w.late.length} à relancer` : unfinished ? `${view.guests.length - unfinished} sur ${view.guests.length}` : "tout le monde ✓"} colour="var(--cat-jeux)">
          <Follow view={view} run={run} pending={pending} />
        </Opener>
      )}
      {(lost > 0 || sent.length > 0) && (
        <button type="button" aria-haspopup="dialog" onClick={() => setReport(true)} className="fete-line" style={lost ? tone("var(--accent)") : undefined}>
          <span aria-hidden="true">📬</span>
          <span className="min-w-0">Qui a ouvert son invitation&nbsp;?</span>
          <strong>{lost ? `${lost} pas parti${s(lost)}` : `${sent.filter((g) => g.openedAt).length} sur ${sent.length}`}</strong>
          <span aria-hidden="true">›</span>
        </button>
      )}
      <div role="group" aria-label="Ne voir que" className="grid grid-cols-4 gap-1.5">
        {GROUPS.map((a) => {
          const n = view.guests.filter((g) => g.answer === a.id).length;
          return (
            <button key={a.id} type="button" aria-pressed={only === a.id} onClick={() => setOnly(only === a.id ? null : a.id)} className="fete-tile fete-count" style={tone(a.colour)}>
              <strong className="tabular-nums">{n}</strong>
              <span>{n === 1 ? a.one : a.many}</span>
            </button>
          );
        })}
      </div>
      {shown.length > 0 ? (
        <Card className={rows}>
          {shown.map((g) => (
            <GuestLine key={g.id} view={view} guest={g} onOpen={() => setOpened(g.id)} />
          ))}
        </Card>
      ) : (
        <p className="py-2 text-center text-sm text-muted">Personne ici pour l&apos;instant.</p>
      )}
      <Opener look="solid" icon="👥" title="＋ Ajouter des invités">
        <AddGuests view={view} run={run} pending={pending} />
      </Opener>
      {guest && <GuestWindow key={guest.id} view={view} run={run} pending={pending} guest={guest} onInvite={() => void invite([guest.id])} onClose={() => setOpened(null)} />}
      {report && (
        <Window title="Les invitations" icon="📬" onClose={() => setReport(false)}>
          <div className="flex flex-col gap-3">
            <Mails view={view} />
          </div>
        </Window>
      )}
    </section>
  );
}

const SHORT_DATE = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" });

/** What became of their invitation, said in full: « invité·e » alone didn't tell whether a mail had left. */
function invitation(g: Guest): string {
  const on = g.invitedAt ? ` le ${SHORT_DATE.format(new Date(g.invitedAt))}` : "";
  if (g.mailError) return `le mail n'est pas parti : ${g.mailError}`;
  if (!g.invited) return reachable(g) ? "pas encore invité·e" : "envoie-lui son lien";
  if (g.invitedBy === "link") return `lien copié${on}`;
  if (g.invitedBy === "whatsapp") return `message WhatsApp préparé${on}`;
  if (g.invitedBy === "mail") return `mail parti${on}`;
  if (g.invitedBy === "notif" || g.mailsOff) return `notification du club${on}, sans mail (ses mails du Nouvel an sont coupés)`;
  return `invitation envoyée${on}`;
}

const MISSING: Record<string, string> = { meals: "repas à dire", bring: "quoi ramener ?", sleep: "couchage à dire" };

/** Where they stand, in two words. */
function state(view: EditionView, g: Guest): { words: string; colour: string } {
  if (g.answer === "no") return { words: "vient pas", colour: "var(--muted)" };
  if (g.answer === "maybe") return { words: "peut-être", colour: "var(--cat-jeux)" };
  if (g.answer === "pending") {
    if (g.mailError) return { words: "mail non parti", colour: "var(--accent)" };
    if (g.openedAt && g.token !== view.me?.token) return { words: "vu, pas répondu", colour: "var(--cat-jeux)" };
    return { words: g.invited || g.token === view.me?.token ? "pas répondu" : "à inviter", colour: "var(--cat-menage)" };
  }
  const left = view.following.filter((f) => f.step !== "answer" && f.missing.includes(g.id));
  if (!left.length) return { words: "tout rempli ✓", colour: "var(--primary)" };
  return { words: left.length > 1 ? `${left.length} choses à dire` : (MISSING[left[0]!.step] ?? "à compléter"), colour: "var(--cat-jeux)" };
}

const role = (view: EditionView, g: Guest) => {
  const id = view.memberIds[g.id];
  if (!id) return null;
  return id === view.hostMemberId ? "host" : view.cohosts.some((c) => c.memberId === id) ? "cohost" : null;
};

function GuestLine({ view, guest: g, onOpen }: { view: EditionView; guest: Guest; onOpen: () => void }) {
  const it = state(view, g);
  const sub = [
    role(view, g) ? "organise" : "",
    g.answer === "pending" ? (g.token === view.me?.token ? "" : invitation(g)) : "",
    g.answer === "yes" && g.days ? g.days.map((d) => dayLabel(d).replace(/^\S+ /, "")).join(", ") : "",
    g.answer === "yes" ? view.options.find((o) => o.id === g.optionId)?.label : "",
    g.diet,
    g.note,
  ].filter(Boolean);
  return <Row lead={<Avatar name={g.name} />} title={g.name} sub={sub.join(" · ")} end={<Pill colour={it.colour}>{it.words}</Pill>} onClick={onOpen} />;
}

type Part = "answer" | "invite" | "about";

/** All there is about a guest, in three parts: their answer, how they are invited, who they are. */
function GuestWindow({ view, run, pending, guest: g, onInvite, onClose }: P & { guest: Guest; onInvite: () => void; onClose: () => void }) {
  const self = g.token === view.me?.token;
  const [part, setPart] = useState<Part>(g.answer === "pending" && !self ? "invite" : "answer");
  return (
    <Window title={g.name} icon="👤" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="fete-seg">
          <Choice
            label="Que voir"
            value={part}
            options={[
              { id: "answer", label: "Sa réponse" },
              { id: "invite", label: "L'inviter" },
              { id: "about", label: "Ses infos" },
            ]}
            onChange={setPart}
          />
        </div>
        {part === "answer" && <AnswerPart view={view} run={run} pending={pending} guest={g} />}
        {part === "invite" && <InvitePart view={view} run={run} pending={pending} guest={g} self={self} onInvite={onInvite} />}
        {part === "about" && <AboutPart view={view} run={run} pending={pending} guest={g} self={self} onGone={onClose} />}
      </div>
    </Window>
  );
}

/** What an organizer already knows of a guest, filled in for them: they find it on their page. */
function AnswerPart({ view, run, pending, guest: g }: P & { guest: Guest }) {
  const [diet, setDiet] = useState(g.diet);
  const [note, setNote] = useState(g.note);
  const name = first(g.name);
  const changed = diet.trim() !== g.diet || note.trim() !== g.note;
  return (
    <>
      <label className={field}>
        {`${name} vient\u00a0?`}
        <Select aria-label={`Réponse de ${g.name}`} value={g.answer} disabled={pending} onChange={(e) => void run({ type: "answer", guestId: g.id, answer: e.target.value })}>
          {ANSWERS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label}
            </option>
          ))}
        </Select>
      </label>
      <Attendance view={view} run={run} guestId={g.id} />
      {view.options.length > 0 && g.answer !== "no" && (
        <label className={field}>
          Son option
          <Select aria-label={`Option de ${g.name}`} value={g.optionId ?? ""} disabled={pending} onChange={(e) => void run({ type: "answer", guestId: g.id, optionId: e.target.value || null })}>
            <option value="">Sans option</option>
            {view.options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label} · {euros(o.priceCents)}
              </option>
            ))}
          </Select>
        </label>
      )}
      {view.modules.includes("bring") && g.answer !== "no" && view.meals.length > 0 && <Brings view={view} run={run} pending={pending} guest={g} />}
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void run({ type: "answer", guestId: g.id, ...(diet.trim() !== g.diet ? { diet } : {}), ...(note.trim() !== g.note ? { note } : {}) }, "Fiche enregistrée");
        }}
      >
        <label className={field}>
          Ce que {name} ne mange pas
          <Input aria-label={`Régime de ${g.name}`} value={diet} onChange={(e) => setDiet(e.target.value)} placeholder="Végétarien, sans gluten…" maxLength={200} />
        </label>
        <label className={field}>
          Une note
          <Input aria-label={`Note sur ${g.name}`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Arrive tard, vient en train…" maxLength={200} />
        </label>
        {changed && (
          <Button type="submit" disabled={pending}>
            Enregistrer sa fiche
          </Button>
        )}
      </form>
    </>
  );
}

/** What this guest brings, written for them: the meal, then the same window as theirs. */
function Brings({ view, run, pending, guest: g }: P & { guest: Guest }) {
  const meals = view.meals.filter((m) => (!g.days || g.days.includes(m.day)) && (!view.modules.includes("presence") || (g.invitedTo.includes(m.id) && (!g.meals || g.meals.includes(m.id)))));
  const [picked, setPicked] = useState("");
  const [adding, setAdding] = useState(false);
  const name = first(g.name);
  const mealId = meals.some((m) => m.id === picked) ? picked : (meals[0]?.id ?? "");
  const where = new Map(view.meals.map((m) => [m.id, `${m.label}, ${dayLabel(m.day)}`]));
  const dishes = view.dishes.filter((d) => d.guestId === g.id && !d.idea);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted">Ce que {name} apporte</p>
      {dishes.map((d) => (
        <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface-raised px-3 py-2 text-sm">
          <span>
            <span className="block font-bold text-ink">{d.name}</span>
            <span className="block text-xs text-muted">{where.get(d.mealId)}</span>
          </span>
          <Remove label="Retirer" confirmLabel={`Retirer « ${d.name} »`} onConfirm={() => run({ type: "dropDish", id: d.id })} />
        </div>
      ))}
      {meals.length > 0 && (
        <div className="flex gap-2">
          <Select aria-label={`À quel repas : ${g.name}`} value={mealId} onChange={(e) => setPicked(e.target.value)} className="min-w-0 flex-1">
            {meals.map((m) => (
              <option key={m.id} value={m.id}>
                {where.get(m.id)}
              </option>
            ))}
          </Select>
          <Button type="button" variant="ghost" aria-haspopup="dialog" aria-label={`Ajouter ce que ${name} apporte`} onClick={() => setAdding(true)}>
            ＋ Ajouter
          </Button>
        </div>
      )}
      {adding && <Bringing view={view} run={run} pending={pending} mealId={mealId} who={{ id: g.id, name }} mine={false} onClose={() => setAdding(false)} />}
    </div>
  );
}

/** Their link, by WhatsApp or copied: the message is written by the club, sent by the organizer. */
function ByHand({ view, run, guest: g }: { view: EditionView; run: Run; guest: Guest }) {
  if (!g.token) return null;
  const link = () => `${window.location.origin}/nouvel-an/${g.token}`;
  const copy = async () => {
    await navigator.clipboard?.writeText(link());
    if (!g.invited && !reachable(g)) await run({ type: "linkCopied", guestId: g.id }, "Lien copié");
    else toast("Lien copié");
  };
  const whatsapp = () => {
    const message = view.inviteText
      ? [forGuest(view.inviteText, g.name, g.when), /\{dates\}/i.test(view.inviteText) ? "" : `📅 ${g.when}${view.place ? `\n📍 ${view.place}` : ""}`, link()].filter(Boolean).join("\n\n")
      : `Salut ${first(g.name)} ! Je t'invite au « ${view.title} », ${g.when}${view.place ? ` (${view.place})` : ""}. Dis-moi si tu viens ici, pas besoin de compte : ${link()}`;
    window.open(whatsappLink(g.phone, message), "_blank", "noopener,noreferrer");
    void run({ type: "whatsapp", guestId: g.id });
  };
  return (
    <div className="grid grid-cols-2 gap-2">
      <Button type="button" onClick={whatsapp}>
        💬 WhatsApp
      </Button>
      <Button type="button" variant="ghost" onClick={() => void copy()}>
        🔗 Copier son lien
      </Button>
    </div>
  );
}

function InvitePart({ view, run, pending, guest: g, self, onInvite }: P & { guest: Guest; self: boolean; onInvite: () => void }) {
  const name = first(g.name);
  return (
    <>
      {!self && <p className="text-sm text-ink first-letter:uppercase">{invitation(g)}</p>}
      {self ? <p className="text-sm text-muted">Reçois-la aussi, pour voir ce que les autres voient.</p> : <ByHand view={view} run={run} guest={g} />}
      {reachable(g) && (
        <Button type="button" variant="ghost" disabled={pending} onClick={onInvite}>
          ✉️ {self ? "M'envoyer l'invitation" : g.invited ? "Renvoyer l'invitation" : "Envoyer l'invitation"}
        </Button>
      )}
      {view.modules.includes("presence") && view.meals.length > 1 ? (
        <More title={`🙋 À quels repas inviter ${name}`}>
          <p className="text-xs text-muted">Ce qui est barré, {name} ne le voit pas.</p>
          <InviteGrid view={view} invited={g.invitedTo} openDays={g.openDays} disabled={pending} onChange={(mealIds, days) => void run({ type: "invitedMeals", guestId: g.id, mealIds, days })} />
        </More>
      ) : (
        view.days.length > 1 && (
          <More title={`🙋 Quels jours inviter ${name}`}>
            <p className="text-xs text-muted">Les jours barrés, {name} ne peut pas les choisir.</p>
            <DayToggles days={view.days} value={g.openDays} disabled={pending} onChange={(days) => void run({ type: "openDays", guestId: g.id, days })} />
          </More>
        )
      )}
    </>
  );
}

/**
 * The name a guest goes by here, and their account: a guest by mail who turns out to be a member is
 * tied to it (they then find the evening in their own list), or a wrong tie undone.
 */
function AboutPart({ view, run, pending, guest: g, self, onGone }: P & { guest: Guest; self: boolean; onGone: () => void }) {
  const [f, setF] = useState({ name: g.name, phone: g.phone ?? "", email: g.email ?? "" });
  const [memberId, setMemberId] = useState("");
  const [confirm, setConfirm] = useState(false);
  const chosen = view.invitable.find((m) => m.id === memberId);
  const organizes = role(view, g);
  const change = {
    name: !!f.name.trim() && f.name.trim() !== g.name,
    phone: f.phone.trim() !== (g.phone ?? ""),
    email: !g.isMember && !!f.email.trim() && f.email.trim() !== (g.email ?? ""),
  };
  return (
    <>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const calls: Record<string, unknown>[] = [
            ...(change.name ? [{ type: "renameGuest", guestId: g.id, name: f.name }] : []),
            ...(change.phone ? [{ type: "phone", guestId: g.id, phone: f.phone }] : []),
            ...(change.email ? [{ type: "editEmail", guestId: g.id, name: f.name.trim() || g.name, email: f.email }] : []),
          ];
          for (const call of calls) if (!(await run(call))) return;
          toast("Infos enregistrées");
        }}
      >
        <label className={field}>
          Son nom ici
          <Input aria-label={`Nom affiché pour ${g.name}`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={60} />
        </label>
        <label className={field}>
          Son numéro, pour WhatsApp
          <Input aria-label={`Numéro de ${g.name}`} type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="06…" maxLength={40} />
        </label>
        {g.isMember ? (
          <p className="text-sm text-muted">Membre du CLHUB{g.accountName && g.accountName !== g.name ? ` : ${g.accountName}` : ""}</p>
        ) : (
          <label className={field}>
            Son mail
            <Input aria-label={`Adresse mail de ${g.name}`} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="son@adresse.fr" />
          </label>
        )}
        <Button type="submit" disabled={pending || !f.name.trim() || !(change.name || change.phone || change.email)}>
          Enregistrer ses infos
        </Button>
      </form>
      {!g.isMember &&
        (confirm && chosen ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-line p-3 text-sm">
            <p>
              {chosen.name} retrouvera ce Nouvel an dans son compte et ouvrira la page de {g.name}. Les autres continuent de voir « {g.name}{" "}», et ses mails partiront à l&apos;adresse du compte.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={pending} onClick={async () => (await run({ type: "linkMember", guestId: g.id, memberId })) && setConfirm(false)}>
                Associer au compte {chosen.name}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setConfirm(false)}>
                Ne pas associer
              </Button>
            </div>
          </div>
        ) : (
          view.invitable.length > 0 && (
            <More title="C'est un membre du CLHUB ?">
              <Select aria-label={`Compte du club de ${g.name}`} value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                <option value="">Son compte…</option>
                {view.invitable.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Select>
              <Button type="button" variant="ghost" disabled={pending || !memberId} onClick={() => setConfirm(true)}>
                Associer au compte
              </Button>
            </More>
          )
        ))}
      {!self && (
        <div className="flex flex-wrap items-center gap-3">
          {g.isMember && organizes !== "host" && (
            <TextButton disabled={pending} onClick={() => void run({ type: "cohost", memberId: view.memberIds[g.id], on: !organizes }, organizes ? `${g.name} n'organise plus` : `${g.name} organise avec toi et peut tout modifier`)}>
              {organizes ? "Retirer des organisateurs" : "🤝 Organise avec moi"}
            </TextButton>
          )}
          {g.isMember && (
            <Remove
              label="Détacher du compte"
              confirmLabel="Détacher du compte"
              question={`${g.name} redevient un·e invité·e par mail, à l'adresse de son compte. Son lien perso ne change pas.`}
              onConfirm={() => run({ type: "unlinkMember", guestId: g.id })}
            />
          )}
          <Remove
            label="Retirer de la liste"
            confirmLabel={`Retirer ${g.name}`}
            onConfirm={async () => {
              if (await run({ type: "removeGuest", guestId: g.id })) onGone();
            }}
          />
        </div>
      )}
    </>
  );
}
