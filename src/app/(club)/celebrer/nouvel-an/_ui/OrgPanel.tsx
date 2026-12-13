"use client";

import { useState } from "react";
import { Card } from "@/core/ui/components/Card";
import { Button } from "@/core/ui/components/Button";
import { Input, Select, Textarea } from "@/core/ui/components/Field";
import { SectionTitle } from "@/core/ui/components/Heading";
import { centsForInput, euros } from "@/core/money";
import type { EditionView, ItemRow } from "@/modules/nouvel-an/data";
import { RULES, ruleSentence, type Split } from "@/modules/nouvel-an/domain/plan";
import { MAIN_MOMENTS, MODULES, MOMENTS, TEMPLATE_LISTS, TEMPLATE_TASKS } from "@/modules/nouvel-an/domain/template";
import { GuestSheet } from "./GuestSheet";
import { InviteGrid } from "./InviteGrid";
import { Messages } from "./Messages";
import { forGuest } from "@/modules/nouvel-an/domain/invite";
import { whatsappLink } from "@/modules/nouvel-an/domain/phone";
import { nyeOrgAction } from "../actions";
import { DeleteEditionButton } from "./DeleteEditionButton";
import { AddGuests } from "./AddGuests";
import { ExpenseForm, ExpenseRow, nightsNote, packs } from "./GuestScreen";
import { Courses, MealsBoard } from "./Meals";
import { Sleep } from "./Sleep";
import { Follow } from "./Follow";
import { ShoppingLines, shoppingOf } from "./Menus";
import { ANSWERS, Chip, DayToggles, ErrorLine, Remove, TextButton, dayLabel, useNye, type Run } from "./kit";
import { Avatar, DateBadge, dayTone, momentLook, tone } from "./fete";

type Tab = "invites" | "suivi" | "repas" | "couchage" | "missions" | "listes" | "budget" | "reglages";
const TABS: { id: Tab; label: string; icon: string; colour: string }[] = [
  { id: "invites", label: "Invités", icon: "👥", colour: "var(--cat-menage)" },
  { id: "suivi", label: "Suivi", icon: "📊", colour: "var(--primary)" },
  { id: "repas", label: "Les repas", icon: "🍽️", colour: "var(--cat-bricolage)" },
  { id: "couchage", label: "Couchage", icon: "🛏️", colour: "var(--cat-festif)" },
  { id: "missions", label: "Missions", icon: "🎯", colour: "var(--accent)" },
  { id: "listes", label: "Liste de courses", icon: "🛒", colour: "var(--cat-jardinage)" },
  { id: "budget", label: "Budget", icon: "💶", colour: "var(--cat-jeux)" },
  { id: "reglages", label: "Réglages", icon: "⚙️", colour: "var(--cat-autre)" },
];

type P = { view: EditionView; run: Run; pending: boolean };

/** The organizers' panel: everything can be changed, added, taken away. */
export function OrgPanel({ initialView }: { initialView: EditionView }) {
  const { view, pending, error, run } = useNye(initialView, (input) => nyeOrgAction(initialView.code, input));
  const [chosen, setTab] = useState<Tab>("invites");
  const shown = TABS.filter((t) => (t.id !== "couchage" || view.modules.includes("sleep")) && (t.id !== "missions" || view.modules.includes("missions")) && (t.id !== "listes" || view.modules.includes("lists") || view.meals.length > 0) && (t.id !== "budget" || view.modules.includes("budget")));
  const tab = shown.some((t) => t.id === chosen) ? chosen : "invites";
  return (
    <div className="fete mt-5 flex flex-col gap-6" style={tone(TABS.find((t) => t.id === tab)!.colour)} aria-busy={pending}>
      <nav aria-label="Organisation" className="grid grid-cols-4 gap-2 sm:sticky sm:top-0 sm:z-10 sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none sm:bg-ground/95 sm:py-2 sm:backdrop-blur">
        {shown.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className="fete-tile" style={tone(t.colour)}>
            <span aria-hidden="true">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
      <ErrorLine error={error} />
      {tab === "invites" && <Guests view={view} run={run} pending={pending} />}
      {tab === "suivi" && <Follow view={view} run={run} pending={pending} />}
      {tab === "repas" && <Meals view={view} run={run} pending={pending} />}
      {tab === "couchage" && <Sleep view={view} run={run} pending={pending} org />}
      {tab === "missions" && <Tasks view={view} run={run} pending={pending} />}
      {tab === "listes" && <ListsTab view={view} run={run} pending={pending} />}
      {tab === "budget" && <BudgetTab view={view} run={run} pending={pending} />}
      {tab === "reglages" && <Settings view={view} run={run} pending={pending} />}
    </div>
  );
}

// ───────── Invités ─────────

function Guests({ view, run, pending }: P) {
  const count = (a: string) => view.guests.filter((g) => g.answer === a).length;
  const notInvited = view.guests.filter((g) => !g.invited && reachable(g) && g.token !== view.me?.token).length;
  const byHand = view.guests.filter((g) => !g.invited && !reachable(g)).length;
  return (
    <section className="flex flex-col gap-4">
      <div className="grid grid-cols-4 gap-2">
        {(
          [
            ["yes", "viennent", "🥳", "var(--primary)"],
            ["maybe", "peut-être", "🤔", "var(--cat-jeux)"],
            ["pending", "sans réponse", "⏳", "var(--cat-menage)"],
            ["no", "ne viennent pas", "😢", "var(--cat-autre)"],
          ] as const
        ).map(([answer, words, icon, colour]) => (
          <p key={answer} className="fete-tile" style={tone(colour)}>
            <span aria-hidden="true">{icon}</span>
            <strong className="text-xl tabular-nums">{count(answer)}</strong> <span className="text-[0.7rem] text-muted">{words}</span>
          </p>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={pending || notInvited === 0} onClick={() => void run({ type: "invite", guestIds: null })}>
          {notInvited ? `Envoyer les invitations (${notInvited})` : byHand ? "Aucun mail à envoyer" : "Tout le monde est invité"}
        </Button>
        {view.me && (
          <a href={`/nouvel-an/${view.me.token}`} className="text-sm text-muted underline underline-offset-2 hover:text-ink">
            Voir ma page d&apos;invité
          </a>
        )}
      </div>
      <p className="text-sm text-muted">Chacun reçoit son lien perso (sans compte) pour répondre : s&apos;il vient, quels jours, son option, son régime.</p>
      {byHand > 0 && (
        <p className="text-justify text-sm text-ink">
          {byHand} invité{byHand > 1 ? "s" : ""} sans mail : envoie {byHand > 1 ? "leur lien depuis leur ligne" : "son lien depuis sa ligne"}, par WhatsApp ou en le copiant.
        </p>
      )}

      <Card className="divide-y divide-line-soft">
        {view.guests.map((g) => (
          <GuestRow key={g.id} view={view} run={run} pending={pending} guest={g} />
        ))}
      </Card>

      <AddGuests view={view} run={run} pending={pending} />
    </section>
  );
}

/** Whether the club can write to them itself: an account, or a mail. */
const reachable = (g: EditionView["guests"][number]) => g.isMember || !!g.email;

const SHORT_DATE = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" });

/** What became of their invitation, said in full: « invité·e » alone didn't tell whether a mail had left. */
function invitation(g: EditionView["guests"][number]): string {
  const on = g.invitedAt ? ` le ${SHORT_DATE.format(new Date(g.invitedAt))}` : "";
  if (g.mailError) return "le mail n'est pas parti";
  if (!g.invited) return reachable(g) ? "pas encore invité·e" : "envoie-lui son lien";
  if (g.invitedBy === "link") return `lien copié${on}`;
  if (g.invitedBy === "whatsapp") return `message WhatsApp préparé${on}`;
  if (g.invitedBy === "mail") return `mail parti${on}`;
  if (g.invitedBy === "notif" || g.mailsOff) return `notification du club${on}, sans mail (ses mails du Nouvel an sont coupés)`;
  return `invitation envoyée${on}`;
}

function GuestRow({ view, run, pending, guest: g }: P & { guest: EditionView["guests"][number] }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const option = view.options.find((o) => o.id === g.optionId);
  const self = g.token === view.me?.token;
  const memberId = memberOf(view, g.id);
  const cohost = !!memberId && view.cohosts.some((c) => c.memberId === memberId);
  const host = !!memberId && memberId === view.hostMemberId;
  const copyLink = async () => {
    await navigator.clipboard?.writeText(`${window.location.origin}/nouvel-an/${g.token}`);
    setCopied(true);
    if (!g.invited && !reachable(g)) await run({ type: "linkCopied", guestId: g.id });
  };
  // The message is written by the club, sent by the organizer from their own WhatsApp.
  const whatsapp = () => {
    if (!g.token) return;
    const link = `${window.location.origin}/nouvel-an/${g.token}`;
    const message = view.inviteText
      ? [forGuest(view.inviteText, g.name, g.when), /\{dates\}/i.test(view.inviteText) ? "" : `📅 ${g.when}${view.place ? `\n📍 ${view.place}` : ""}`, link].filter(Boolean).join("\n\n")
      : `Salut ${g.name.split(" ")[0]} ! Je t'invite au « ${view.title} », ${g.when}${view.place ? ` (${view.place})` : ""}. Dis-moi si tu viens ici, pas besoin de compte : ${link}`;
    window.open(whatsappLink(g.phone, message), "_blank", "noopener,noreferrer");
    void run({ type: "whatsapp", guestId: g.id });
  };
  return (
    <div className="px-4 py-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full flex-wrap items-center gap-3 text-left">
        <Avatar name={g.name} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-ink">{g.name}</span>
          <span className="block text-xs text-muted">
            {g.isMember ? (g.accountName && g.accountName !== g.name ? `membre : ${g.accountName}` : "membre") : (g.email ?? "sans mail")} · {ANSWERS.find((a) => a.id === g.answer)?.short}
            {g.days ? ` · ${g.days.map(dayLabel).join(", ")}` : ""}
            {option ? ` · ${option.label}` : ""}
            {g.diet ? ` · ${g.diet}` : ""}
          </span>
          {!self && g.answer === "pending" && <span className={`block text-xs ${g.mailError || !g.invited ? "text-ink" : "text-muted"}`}>{invitation(g)}</span>}
        </span>
        <span className="flex flex-wrap gap-1.5">
          {(cohost || host) && <Chip tone="ok">{host ? "a créé l'évènement" : "organise"}</Chip>}
          {g.mailError && <Chip tone="bad">mail non parti</Chip>}
          {g.paidDeclared && <Chip tone="ok">dit avoir payé</Chip>}
        </span>
      </button>
      {!open && !self && g.answer === "pending" && (
        <div className="flex flex-wrap items-center gap-x-4">
          {g.token && <TextButton onClick={copyLink}>{copied ? "Lien copié ✓" : "Copier son lien"}</TextButton>}
          {g.token && <TextButton onClick={whatsapp}>Inviter par WhatsApp</TextButton>}
          {g.invited && reachable(g) && (
            <TextButton disabled={pending} onClick={() => void run({ type: "invite", guestIds: [g.id] })}>
              Renvoyer l&apos;invitation
            </TextButton>
          )}
        </div>
      )}
      {open && (
        <div className="mt-3 flex flex-col gap-3">
          <Select aria-label={`Réponse de ${g.name}`} value={g.answer} disabled={pending} onChange={(e) => void run({ type: "answer", guestId: g.id, answer: e.target.value })} className="w-56!">
            {ANSWERS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </Select>
          {view.days.length > 1 && <DayToggles days={view.days} value={g.days} disabled={pending} onChange={(days) => void run({ type: "answer", guestId: g.id, days })} />}
          {view.options.length > 0 && (
            <Select aria-label={`Option de ${g.name}`} value={g.optionId ?? ""} disabled={pending} onChange={(e) => void run({ type: "answer", guestId: g.id, optionId: e.target.value || null })} className="w-64!">
              <option value="">Sans option</option>
              {view.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label} · {euros(o.priceCents)}
                </option>
              ))}
            </Select>
          )}
          {view.modules.includes("presence") && view.meals.length > 1 ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted">Invité à (ce qui est barré, {g.name} ne le voit pas)</span>
              <InviteGrid view={view} invited={g.invitedTo} openDays={g.openDays} disabled={pending} onChange={(mealIds, days) => void run({ type: "invitedMeals", guestId: g.id, mealIds, days })} />
            </div>
          ) : (
            view.days.length > 1 && (
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted">Invité pour (les autres jours, {g.name} ne peut pas les choisir)</span>
                <DayToggles days={view.days} value={g.openDays} disabled={pending} onChange={(days) => void run({ type: "openDays", guestId: g.id, days })} />
              </div>
            )
          )}
          <GuestSheet view={view} run={run} pending={pending} guest={g} />
          <GuestIdentity view={view} run={run} pending={pending} guest={g} />
          <div className="flex flex-wrap items-center gap-3">
            {g.token && (
              <TextButton onClick={copyLink}>{copied ? "Lien copié ✓" : "Copier son lien"}</TextButton>
            )}
            {!self && g.token && <TextButton onClick={whatsapp}>Inviter par WhatsApp</TextButton>}
            {!self && reachable(g) && (
              <TextButton disabled={pending} onClick={() => void run({ type: "invite", guestIds: [g.id] })}>
                {g.invited ? "Renvoyer l'invitation" : "Envoyer l'invitation"}
              </TextButton>
            )}
            {view.organizer && g.isMember && !self && !host && (
              <TextButton disabled={pending} onClick={() => void run({ type: "cohost", memberId, on: !cohost }, cohost ? `${g.name} n'organise plus` : `${g.name} organise avec toi et peut tout modifier`)}>
                {cohost ? "Retirer des organisateurs" : "Ajouter aux organisateurs"}
              </TextButton>
            )}
            {!self && <Remove label="Retirer de la liste" confirmLabel={`Retirer ${g.name}`} onConfirm={() => void run({ type: "removeGuest", guestId: g.id })} />}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * The name a guest goes by here, and their account: a guest by mail who turns out to be a member is
 * tied to it (they then find the evening in their own list), or a wrong tie undone.
 */
function GuestIdentity({ view, run, pending, guest: g }: P & { guest: EditionView["guests"][number] }) {
  const [name, setName] = useState(g.name);
  const [email, setEmail] = useState(g.email ?? "");
  const [phone, setPhone] = useState(g.phone ?? "");
  const [memberId, setMemberId] = useState("");
  const [confirm, setConfirm] = useState(false);
  const chosen = view.invitable.find((m) => m.id === memberId);
  return (
    <div className="flex flex-col gap-2">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run({ type: "renameGuest", guestId: g.id, name });
        }}
      >
        <Input aria-label={`Nom affiché pour ${g.name}`} value={name} onChange={(e) => setName(e.target.value)} className="w-48!" maxLength={60} />
        <Button type="submit" variant="ghost" disabled={pending || !name.trim() || name.trim() === g.name}>
          Renommer
        </Button>
      </form>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run({ type: "phone", guestId: g.id, phone }, "Numéro enregistré");
        }}
      >
        <Input aria-label={`Numéro de ${g.name}`} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Son numéro, pour WhatsApp" className="w-56!" maxLength={40} />
        <Button type="submit" variant="ghost" disabled={pending || phone.trim() === (g.phone ?? "")}>
          Enregistrer son numéro
        </Button>
      </form>
      {!g.isMember && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run({ type: "editEmail", guestId: g.id, name: g.name, email }, "Adresse enregistrée");
          }}
        >
          <Input aria-label={`Adresse mail de ${g.name}`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="son@adresse.fr" className="min-w-48 flex-1" />
          <Button type="submit" variant="ghost" disabled={pending || !email.trim() || email.trim() === g.email}>
            Enregistrer son mail
          </Button>
        </form>
      )}
      {g.isMember ? (
        g.token !== view.me?.token && (
          <Remove
            label="Détacher du compte"
            confirmLabel="Détacher du compte"
            question={`${g.name} redevient un·e invité·e par mail, à l'adresse de son compte. Son lien perso ne change pas.`}
            onConfirm={() => void run({ type: "unlinkMember", guestId: g.id })}
          />
        )
      ) : confirm && chosen ? (
        <div className="flex flex-col gap-2 rounded-xl border border-line p-3 text-sm">
          <p>
            {chosen.name} retrouvera ce Nouvel an dans son compte et ouvrira la page de {g.name}. Les autres continuent de voir « {g.name} », et ses mails partiront à l&apos;adresse du compte.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={pending}
              onClick={async () => {
                if (await run({ type: "linkMember", guestId: g.id, memberId })) setConfirm(false);
              }}
            >
              Associer au compte {chosen.name}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirm(false)}>
              Annuler
            </Button>
          </div>
        </div>
      ) : (
        view.invitable.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Select aria-label={`Compte du club de ${g.name}`} value={memberId} onChange={(e) => setMemberId(e.target.value)} className="min-w-48 flex-1">
              <option value="">C&apos;est un membre ? Son compte…</option>
              {view.invitable.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
            <Button type="button" variant="ghost" disabled={pending || !memberId} onClick={() => setConfirm(true)}>
              Associer au compte
            </Button>
          </div>
        )
      )}
    </div>
  );
}

// ───────── Les repas ─────────

function Meals({ view, run, pending }: P) {
  const [day, setDay] = useState(view.days[0] ?? "");
  const [label, setLabel] = useState("");
  return (
    <section className="flex flex-col gap-4">
      <div>
        <SectionTitle>🍽️ Les repas</SectionTitle>
        <p className="mt-1 text-justify text-sm text-muted">
          Repas par repas : ce que chacun apporte, les idées à prendre et le menu. Touche une ligne pour ouvrir sa fiche : un plat a ses parts, ses ingrédients et sa recette, un jeu son nombre de joueurs.
        </p>
      </div>
      <DayMeals view={view} run={run} pending={pending} />
      <MealsBoard view={view} run={run} pending={pending} manage={(m) => {
        const sameDay = view.meals.filter((x) => x.day === m.day);
        const at = sameDay.findIndex((x) => x.id === m.id);
        return (
          <>
          {sameDay.length > 1 && (
            <div className="flex flex-wrap gap-2 border-t border-line-soft pt-2">
              <Button type="button" variant="ghost" aria-label={`Monter : ${m.label}, ${dayLabel(m.day)}`} disabled={pending || at === 0} onClick={() => void run({ type: "moveMeal", id: m.id, dir: -1 })}>
                ↑ Plus tôt
              </Button>
              <Button type="button" variant="ghost" aria-label={`Descendre : ${m.label}, ${dayLabel(m.day)}`} disabled={pending || at === sameDay.length - 1} onClick={() => void run({ type: "moveMeal", id: m.id, dir: 1 })}>
                ↓ Plus tard
              </Button>
            </div>
          )}
          <details className="border-t border-line-soft">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-muted">Modifier ce repas</summary>
            <MealRow meal={m} run={run} pending={pending} />
          </details>
          </>
        );
      }} />
      <form
        className="flex flex-wrap gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run({ type: "meal", id: null, day, label, menu: "" })) setLabel("");
        }}
      >
        <Select aria-label="Jour du repas" value={day} onChange={(e) => setDay(e.target.value)} className="w-40!">
          {view.days.map((d) => (
            <option key={d} value={d}>
              {dayLabel(d)}
            </option>
          ))}
        </Select>
        <Select aria-label="Moment du repas" value={MOMENTS.includes(label) ? label : ""} onChange={(e) => setLabel(e.target.value)} className="w-44!">
          <option value="">Quel repas ?</option>
          {MOMENTS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </Select>
        <Input aria-label="Nom du repas" value={MOMENTS.includes(label) ? "" : label} onChange={(e) => setLabel(e.target.value)} placeholder="ou un autre nom" className="w-40!" maxLength={60} />
        <Button type="submit" variant="ghost" disabled={pending || !label.trim()}>
          Ajouter un repas
        </Button>
      </form>
    </section>
  );
}

/** Each day's breakfast, lunch and dinner: one unticks what isn't planned. */
function DayMeals({ view, run, pending }: P) {
  // Unticking a meal that has a menu or dishes asks first.
  const [drop, setDrop] = useState<string | null>(null);
  const filled = (m: EditionView["meals"][number]) => !!m.menu.trim() || view.dishes.some((d) => d.mealId === m.id);
  return (
    <Card className="flex flex-col gap-2 p-4">
      <SectionTitle>📅 Les repas prévus</SectionTitle>
      <p className="text-justify text-sm text-muted">Décoche ce qui n&apos;est pas prévu. Un repas ajouté se place à son moment ; les boutons « Plus tôt » et « Plus tard » le déplacent ensuite.</p>
      {view.days.map((day, n) => {
        const asked = view.meals.find((m) => m.id === drop && m.day === day);
        return (
          <div key={day} role="group" aria-label={dayLabel(day)} className="flex flex-col gap-2 border-t border-line-soft pt-3" style={tone(dayTone(n))}>
            <div className="flex items-center gap-3">
              <DateBadge day={day} />
              <div className="grid flex-1 grid-cols-3 gap-2">
                {MAIN_MOMENTS.map((label) => {
                  const meal = view.meals.find((m) => m.day === day && m.label === label);
                  const look = momentLook(label);
                  return (
                    <label key={label} className="fete-tile" style={tone(look.colour)}>
                      <input
                        type="checkbox"
                        aria-label={`Prévu : ${label}, ${dayLabel(day)}`}
                        checked={!!meal}
                        disabled={pending}
                        onChange={() => {
                          if (!meal) void run({ type: "meal", id: null, day, label, menu: "" });
                          else if (filled(meal)) setDrop(meal.id);
                          else void run({ type: "removeMeal", id: meal.id });
                        }}
                      />
                      <span aria-hidden="true">{look.icon}</span>
                      {label}
                    </label>
                  );
                })}
              </div>
            </div>
            {asked && (
              <div className="flex flex-wrap items-center gap-3 pb-1">
                <p className="text-sm text-ink">« {asked.label} » a déjà un menu ou des plats, qui partiront avec.</p>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => {
                    setDrop(null);
                    void run({ type: "removeMeal", id: asked.id });
                  }}
                >
                  Retirer ce repas
                </Button>
                <TextButton onClick={() => setDrop(null)}>Le garder</TextButton>
              </div>
            )}
          </div>
        );
      })}
    </Card>
  );
}

function MealRow({ meal, run, pending }: { meal: EditionView["meals"][number]; run: Run; pending: boolean }) {
  const [label, setLabel] = useState(meal.label);
  const [menu, setMenu] = useState(meal.menu);
  const dirty = label !== meal.label || menu !== meal.menu;
  return (
    <div className="flex flex-col gap-2 pb-1">
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Moment du repas" value={MOMENTS.includes(label) ? label : "Autre"} onChange={(e) => setLabel(e.target.value === "Autre" ? "" : e.target.value)} className="w-44!">
          {MOMENTS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
          <option value="Autre">Autre…</option>
        </Select>
        {!MOMENTS.includes(label) && <Input aria-label="Nom du repas" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Nom du repas" className="min-w-40 flex-1 font-semibold" maxLength={60} />}
      </div>
      <Textarea aria-label={`Menu : ${meal.label}`} value={menu} onChange={(e) => setMenu(e.target.value)} placeholder="Le menu, qui cuisine…" className="min-h-16" />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="ghost" disabled={pending || !dirty || !label.trim()} onClick={() => void run({ type: "meal", id: meal.id, day: meal.day, label, menu }, "Repas enregistré")}>
          Enregistrer
        </Button>
        <Remove label="Retirer ce repas" confirmLabel={`Retirer « ${meal.label} »`} onConfirm={() => void run({ type: "removeMeal", id: meal.id })} />
      </div>
    </div>
  );
}

const STATUS = { todo: "À faire", doing: "En cours", done: "Fait" } as const;

function Tasks({ view, run, pending }: P) {
  const poles = [...new Set(view.tasks.map((t) => t.pole))];
  const [pole, setPole] = useState(poles[0] ?? "Coordination");
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle>🎯 Qui fait quoi</SectionTitle>
      <p className="text-sm text-muted">Les invités voient les missions et peuvent dire « je m&apos;en charge ».</p>
      <Suggestions
        title="Missions suggérées (d'après les gros nouvels ans)"
        pending={pending}
        items={TEMPLATE_TASKS.filter((t) => !view.tasks.some((x) => x.title === t.title)).map((t) => ({ key: t.title, label: t.title, hint: t.pole }))}
        onAdd={(key) => void run({ type: "suggestTask", title: key })}
      />
      {poles.map((p, n) => (
        <Card key={p} className="flex flex-col border-l-4 border-l-(--c) p-4" style={tone(dayTone(n))}>
          <h3 className="text-base font-extrabold text-ink">{p}</h3>
          <ul className="mt-2 divide-y divide-line-soft">
            {view.tasks
              .filter((t) => t.pole === p)
              .map((t) => (
                <TaskRow key={t.id} view={view} run={run} pending={pending} task={t} />
              ))}
          </ul>
        </Card>
      ))}
      <form
        className="flex flex-wrap gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run({ type: "task", id: null, pole, title, due, status: "todo", note: "" })) {
            setTitle("");
            setDue("");
          }
        }}
      >
        <PolePicker label="Pôle de la mission" poles={poles} value={pole} onChange={setPole} />
        <Input aria-label="Nouvelle mission" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Une mission" className="min-w-48 flex-1" maxLength={200} />
        <Input aria-label="Échéance" value={due} onChange={(e) => setDue(e.target.value)} placeholder="Échéance" className="w-36!" maxLength={60} />
        <Button type="submit" variant="ghost" disabled={pending || !title.trim() || !pole.trim()}>
          Ajouter la mission
        </Button>
      </form>
    </section>
  );
}

/** A pole among those there are, or a new one to name. */
function PolePicker({ label, poles, value, onChange }: { label: string; poles: string[]; value: string; onChange: (v: string) => void }) {
  const [fresh, setFresh] = useState(poles.length === 0);
  if (fresh)
    return (
      <span className="flex items-center gap-2">
        <Input aria-label={`${label} : nouveau`} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Nom du pôle" className="w-40!" maxLength={60} />
        {poles.length > 0 && (
          <TextButton
            onClick={() => {
              setFresh(false);
              onChange(poles[0]!);
            }}
          >
            Choisir dans la liste
          </TextButton>
        )}
      </span>
    );
  return (
    <Select
      aria-label={label}
      value={value}
      onChange={(e) => {
        const create = e.target.value === "+";
        setFresh(create);
        onChange(create ? "" : e.target.value);
      }}
      className="w-44!"
    >
      {(poles.includes(value) ? poles : [value, ...poles]).map((p) => (
        <option key={p} value={p}>
          {p}
        </option>
      ))}
      <option value="+">+ Nouveau pôle</option>
    </Select>
  );
}

function TaskRow({ view, run, pending, task: t }: P & { task: EditionView["tasks"][number] }) {
  const [who, setWho] = useState("");
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(t.title);
  const [due, setDue] = useState(t.due);
  const [pole, setPole] = useState(t.pole);
  const [menus, setMenus] = useState(t.menus);
  const name = new Map(view.guests.map((g) => [g.id, g.name]));
  const free = view.guests.filter((g) => g.answer !== "no" && !t.guestIds.includes(g.id));
  return (
    <li className="flex flex-col gap-2 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={`min-h-10 text-left text-sm font-semibold ${t.status === "done" ? "text-muted line-through" : "text-ink"}`}>
          {t.title}
          {t.due && <span className="font-normal text-muted"> · {t.due}</span>}
        </button>
        <Select aria-label={`Avancement : ${t.title}`} value={t.status} disabled={pending} onChange={(e) => void run({ type: "taskStatus", taskId: t.id, status: e.target.value })} className="w-32!">
          {Object.entries(STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {t.guestIds.map((id) => (
          <button key={id} type="button" disabled={pending} onClick={() => void run({ type: "takeTask", taskId: t.id, guestId: id, on: false })} aria-label={`Retirer ${name.get(id)} de la mission`} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-primary/50 bg-primary/10 px-2.5 text-xs font-semibold text-ink">
            {name.get(id)} <span aria-hidden>×</span>
          </button>
        ))}
        <Select
          aria-label={`Ajouter quelqu'un : ${t.title}`}
          value={who}
          disabled={pending}
          onChange={async (e) => {
            setWho(e.target.value);
            if (e.target.value && (await run({ type: "takeTask", taskId: t.id, guestId: e.target.value, on: true }))) setWho("");
          }}
          className="w-44!"
        >
          <option value="">+ quelqu&apos;un</option>
          {free.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
      </div>
      {open && (
        <div className="flex flex-wrap items-center gap-2">
          <PolePicker label="Pôle" poles={[...new Set(view.tasks.map((x) => x.pole))]} value={pole} onChange={setPole} />
          <Input aria-label="Mission" value={title} onChange={(e) => setTitle(e.target.value)} className="min-w-48 flex-1" maxLength={200} />
          <Input aria-label="Échéance" value={due} onChange={(e) => setDue(e.target.value)} className="w-32!" maxLength={60} />
          <label className="flex min-h-11 w-full items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={menus} onChange={(e) => setMenus(e.target.checked)} className="h-5 w-5!" />
            Ceux qui la prennent remplissent les menus
          </label>
          <Button type="button" variant="ghost" disabled={pending || !title.trim() || !pole.trim()} onClick={async () => (await run({ type: "task", id: t.id, pole, title, due, status: t.status, note: t.note, menus })) && setOpen(false)}>
            Enregistrer
          </Button>
          <Remove label="Retirer la mission" confirmLabel={`Retirer « ${t.title} »`} onConfirm={() => void run({ type: "removeTask", id: t.id })} />
        </div>
      )}
    </li>
  );
}

// ───────── Listes ─────────

function ListsTab({ view, run, pending }: P) {
  const [name, setName] = useState("");
  const hc = view.headcount;
  return (
    <section className="flex flex-col gap-4">
      {view.modules.includes("lists") && (
        <>
      <Card className="p-4 text-sm">
        <p className="text-ink">
          Calculé pour <strong>{hc.people} personne{hc.people > 1 ? "s" : ""}</strong>
          {hc.overridden ? " (le nombre fixé dans Réglages)" : " (ceux qui ont dit oui)"} sur {hc.days} jour{hc.days > 1 ? "s" : ""} et {hc.meals} repas
          {!hc.overridden && hc.personDays !== hc.people * hc.days ? `, soit ${hc.personDays} journées de présence` : ""}.
        </p>
        <p className="mt-1 text-muted">Chaque article suit sa règle (par personne, par jour, par repas), moins ce qui reste en stock, arrondi au lot. « Ajuster » garde ton chiffre.</p>
      </Card>
      <Suggestions
        title="Listes suggérées"
        pending={pending}
        items={TEMPLATE_LISTS.filter((l) => !view.lists.some((x) => x.name === l.name)).map((l) => ({ key: l.name, label: l.name, hint: `${l.items.length} articles` }))}
        onAdd={(key) => void run({ type: "suggestList", name: key })}
      />
      {view.lists.map((l) =>
        l.kind === "menus" ? (
          <Card key={l.id} className="flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-3">
              <span>
                <span className="block font-display text-lg font-extrabold text-ink">🛒 {l.name}</span>
                <span className="block text-xs text-muted">Les courses communes des repas : les mêmes ingrédients sont additionnés.</span>
              </span>
              <span className="font-semibold tabular-nums text-ink">{euros(l.totalCents)}</span>
            </div>
            <ShoppingLines view={view} run={run} pending={pending} lines={shoppingOf(view, l)} />
          </Card>
        ) : (
          <ListCard key={l.id} view={view} run={run} pending={pending} list={l} />
        ),
      )}
      <form
        className="flex flex-wrap gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run({ type: "list", id: null, name, split: "presence" })) setName("");
        }}
      >
        <Input aria-label="Nouvelle liste" value={name} onChange={(e) => setName(e.target.value)} placeholder="Une nouvelle liste (Petit-déj…)" className="min-w-48 flex-1" maxLength={60} />
        <Button type="submit" variant="ghost" disabled={pending || !name.trim()}>
          Ajouter la liste
        </Button>
      </form>
        </>
      )}
      <Courses view={view} run={run} pending={pending} />
    </section>
  );
}

/** What the model offers, to take one by one: nothing is there until someone asks for it. */
function Suggestions({ title, items, onAdd, pending }: { title: string; items: { key: string; label: string; hint: string }[]; onAdd: (key: string) => void; pending: boolean }) {
  if (!items.length) return null;
  return (
    <details className="rounded-lg border border-line-soft p-3 text-sm">
      <summary className="min-h-9 cursor-pointer font-semibold text-ink">
        {title} ({items.length})
      </summary>
      <ul className="mt-2 divide-y divide-line-soft">
        {items.map((it) => (
          <li key={it.key} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
            <span>
              {it.label} <span className="text-xs text-muted">· {it.hint}</span>
            </span>
            <TextButton disabled={pending} onClick={() => onAdd(it.key)}>
              Ajouter
            </TextButton>
          </li>
        ))}
      </ul>
    </details>
  );
}

const SPLIT_LABEL: Record<Split, string> = { presence: "selon les jours de présence", equal: "à parts égales", options: "selon l'option de chacun" };

function ListCard({ view, run, pending, list: l }: P & { list: EditionView["lists"][number] }) {
  const [adding, setAdding] = useState(false);
  const [rename, setRename] = useState(false);
  const [name, setName] = useState(l.name);
  return (
    <Card className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-3">
        {rename ? (
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await run({ type: "list", id: l.id, name, split: l.split })) setRename(false);
            }}
          >
            <Input aria-label="Nom de la liste" value={name} onChange={(e) => setName(e.target.value)} className="w-48!" maxLength={60} />
            <Button type="submit" variant="ghost" disabled={pending || !name.trim()}>
              Renommer
            </Button>
          </form>
        ) : (
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-display text-lg font-extrabold text-ink">🛍️ {l.name}</span>
            {l.kind !== "menus" && <TextButton onClick={() => setRename(true)}>Renommer</TextButton>}
          </span>
        )}
        <span className="font-semibold tabular-nums text-ink">{euros(l.totalCents)}</span>
      </div>
      <ul className="divide-y divide-line-soft">
        {l.items.map((it) => (
          <ItemLine key={it.id} view={view} run={run} pending={pending} item={it} listId={l.id} />
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3 border-t border-line-soft px-4 py-3">
        {adding ? (
          <ItemForm run={run} pending={pending} listId={l.id} onDone={() => setAdding(false)} />
        ) : (
          <Button type="button" variant="ghost" onClick={() => setAdding(true)}>
            Ajouter un article
          </Button>
        )}
        <Select aria-label={`Partage : ${l.name}`} value={l.split} disabled={pending} onChange={(e) => void run({ type: "list", id: l.id, name: l.name, split: e.target.value })} className="w-60!">
          <option value="presence">Payé {SPLIT_LABEL.presence}</option>
          <option value="equal">Payé {SPLIT_LABEL.equal}</option>
        </Select>
        <Remove label="Retirer la liste" confirmLabel={`Retirer « ${l.name} » et ses articles`} onConfirm={() => void run({ type: "removeList", id: l.id })} />
      </div>
    </Card>
  );
}

function ItemLine({ view, run, pending, item: it, listId }: P & { item: ItemRow; listId: string }) {
  const [edit, setEdit] = useState(false);
  const name = new Map(view.guests.map((g) => [g.id, g.name.split(" ")[0]]));
  const adjusted = it.overridePacks !== null && it.overridePacks !== it.need.computedPacks;
  return (
    <li className="px-4 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => setEdit(!edit)} aria-expanded={edit} className="min-h-10 min-w-0 text-left">
          <span className={`block text-sm font-semibold ${it.bought ? "text-muted line-through" : "text-ink"}`}>
            {it.name} · {packs(it)}
          </span>
          <span className="block text-xs text-muted">
            {ruleSentence(it.rule, it.ratio)}
            {it.rule !== "fixed" ? ` → ${it.need.units.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}${it.unit ? ` ${it.unit}` : ""}` : ""}
            {it.stock > 0 ? ` · ${it.stock} en stock` : ""}
            {adjusted ? ` · ajusté (calcul : ${it.need.computedPacks})` : ""}
            {it.guestId ? ` · ${name.get(it.guestId) ?? "?"} s'en occupe` : ""}
          </span>
        </button>
        <span className="flex items-center gap-3">
          <span className="text-sm tabular-nums text-ink">{it.need.costCents === null ? "—" : euros(it.need.costCents)}</span>
          <label className="flex items-center gap-1.5 text-xs text-muted">
            <input type="checkbox" checked={it.bought} disabled={pending} onChange={(e) => void run({ type: "itemBought", itemId: it.id, bought: e.target.checked })} className="h-5 w-5!" />
            acheté
          </label>
        </span>
      </div>
      {edit && (
        <div className="mt-2 flex flex-col gap-3">
          <ItemForm run={run} pending={pending} listId={listId} item={it} onDone={() => setEdit(false)} />
          <div className="flex flex-wrap items-center gap-3">
            <Select aria-label={`Qui s'occupe de : ${it.name}`} value={it.guestId ?? ""} disabled={pending} onChange={(e) => void run({ type: "takeItem", itemId: it.id, guestId: e.target.value || null, on: !!e.target.value })} className="w-48!">
              <option value="">Personne en charge</option>
              {view.guests
                .filter((g) => g.answer !== "no")
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
            </Select>
            <Remove label="Retirer l'article" confirmLabel={`Retirer « ${it.name} »`} onConfirm={() => void run({ type: "removeItem", id: it.id })} />
          </div>
        </div>
      )}
    </li>
  );
}

function ItemForm({ run, pending, listId, item, onDone }: { run: Run; pending: boolean; listId: string; item?: ItemRow; onDone: () => void }) {
  const [f, setF] = useState({
    name: item?.name ?? "",
    rule: item?.rule ?? "person_day",
    ratio: item ? String(item.ratio).replace(".", ",") : "1",
    unit: item?.unit ?? "",
    perPack: String(item?.perPack ?? 1),
    price: item?.packPriceCents != null ? centsForInput(item.packPriceCents) : "",
    stock: item ? String(item.stock).replace(".", ",") : "0",
    override: item?.overridePacks != null ? String(item.overridePacks) : "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const field = "flex flex-col gap-1 text-xs text-muted";
  return (
    <form
      className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run({ type: "item", id: item?.id ?? null, listId, name: f.name, rule: f.rule, ratio: f.ratio, unit: f.unit, perPack: f.perPack, packPriceCents: f.price, stock: f.stock, overridePacks: f.override }, item ? "Article enregistré" : "Article ajouté")) onDone();
      }}
    >
      <label className={`${field} col-span-2`}>
        Article
        <Input value={f.name} onChange={set("name")} maxLength={60} placeholder="Bières" />
      </label>
      <label className={field}>
        Quantité
        <Input value={f.ratio} onChange={set("ratio")} inputMode="decimal" />
      </label>
      <label className={field}>
        Règle
        <Select value={f.rule} onChange={set("rule")}>
          {RULES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </Select>
      </label>
      <label className={field}>
        Unité
        <Input value={f.unit} onChange={set("unit")} maxLength={60} placeholder="canette 25 cl" />
      </label>
      <label className={field}>
        Unités par lot
        <Input value={f.perPack} onChange={set("perPack")} inputMode="numeric" />
      </label>
      <label className={field}>
        Prix du lot (€)
        <Input value={f.price} onChange={set("price")} inputMode="decimal" placeholder="10,29" />
      </label>
      <label className={field}>
        Déjà en stock (unités)
        <Input value={f.stock} onChange={set("stock")} inputMode="decimal" />
      </label>
      <label className={field}>
        Ajuster (lots)
        <Input value={f.override} onChange={set("override")} inputMode="numeric" placeholder="le calcul" />
      </label>
      <div className="col-span-2 flex items-end gap-2 sm:col-span-3">
        <Button type="submit" disabled={pending || !f.name.trim()}>
          {item ? "Enregistrer" : "Ajouter"}
        </Button>
        <TextButton onClick={onDone}>Annuler</TextButton>
      </div>
    </form>
  );
}

// ───────── Budget ─────────

function BudgetTab({ view, run, pending }: P) {
  const b = view.budget;
  const payers = view.guests.filter((g) => g.answer === "yes");
  const owing = b.accounts.filter((a) => a.balanceCents > 0);
  const toRemind = owing.filter((a) => !view.guests.find((g) => g.id === a.guestId)?.paidDeclared);
  return (
    <section className="flex flex-col gap-6">
      <div>
        <SectionTitle>🧾 Les postes</SectionTitle>
        <p className="mt-1 text-sm text-muted">Une dépense réelle notée sur un poste remplace sa prévision dans les parts, sauf s&apos;il y reste des achats à faire.</p>
        {view.dishes.length > 0 && <p className="mt-1 text-justify text-sm text-muted">Les courses des repas comptent dans « Courses des repas » : si un autre poste prévoyait déjà la nourriture, retire-le.</p>}
        <Card className="mt-3 divide-y divide-line-soft">
          {b.lines.map((l) => {
            const cost = l.key.startsWith("cost:") ? view.costs.find((c) => `cost:${c.id}` === l.key) : null;
            return cost ? (
              <CostLine key={l.key} run={run} pending={pending} cost={cost} line={l} />
            ) : (
              <div key={l.key} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span>
                  <span className="font-semibold text-ink">{l.label}</span>
                  <span className="block text-xs text-muted">
                    {l.key === "other" ? "dépenses sans poste" : `la liste · ${SPLIT_LABEL[l.split]}`}
                    {l.realCents !== null && l.key !== "other" ? ` · prévu ${euros(l.estimateCents)}` : ""}
                    {l.plannedCents > 0 ? ` · ${euros(l.plannedCents)} à avancer` : ""}
                  </span>
                  <MoreToBuy run={run} pending={pending} line={l} />
                </span>
                <span className="tabular-nums">
                  {euros(l.amountCents)}
                  {l.realCents !== null && <span className="ml-1 text-xs text-muted">{l.moreToBuy || l.plannedCents > 0 ? `dont ${euros(l.realCents)} payés` : "réel"}</span>}
                </span>
              </div>
            );
          })}
          <div className="flex justify-between rounded-b-[21px] bg-[color-mix(in_srgb,var(--c)_18%,transparent)] px-4 py-3 text-lg font-extrabold">
            <span>Total</span>
            <span className="tabular-nums">{euros(b.totalCents)}</span>
          </div>
        </Card>
        <NewCost run={run} pending={pending} />
      </div>

      <Options view={view} run={run} pending={pending} />

      <div>
        <SectionTitle>💶 Les parts et les paiements</SectionTitle>
        <p className="mt-1 text-sm text-muted">
          {payers.length} personne{payers.length > 1 ? "s" : ""} paient. Moyenne : {payers.length ? euros(Math.round(b.totalCents / payers.length)) : "—"}.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" disabled={pending || !owing.length} onClick={() => void run({ type: "payMails", kind: "request" })}>
            {view.requestSentAt ? "Renvoyer la demande de participation" : "Envoyer la demande de participation"}
          </Button>
          <Button type="button" variant="ghost" disabled={pending || !toRemind.length} onClick={() => void run({ type: "payMails", kind: "reminder" })}>
            Relancer ceux qui n&apos;ont pas payé ({toRemind.length})
          </Button>
        </div>
        {!view.paymentInfo && <p className="mt-2 text-sm text-muted">Écris d&apos;abord comment payer dans Réglages (« Wero au 06… »).</p>}
        <Card className="mt-3 divide-y divide-line-soft">
          {b.accounts.map((a) => (
            <AccountLine key={a.guestId} view={view} run={run} pending={pending} account={a} />
          ))}
          {!b.accounts.length && <p className="px-4 py-3 text-sm text-muted">Les parts apparaîtront quand des invités auront dit oui.</p>}
        </Card>
      </div>

      <div>
        <SectionTitle>💳 Les dépenses avancées</SectionTitle>
        <Card className="mt-3 divide-y divide-line-soft">
          {view.expenses.map((x) => (
            <div key={x.id} className="px-4 py-2.5 text-sm">
              <ExpenseRow view={view} run={run} pending={pending} expense={x} who={view.guests.find((g) => g.id === x.guestId)?.name ?? "?"} />
            </div>
          ))}
          <div className="px-4 py-3">
            <ExpenseForm view={view} run={run} pending={pending} who={view.guests.map((g) => ({ id: g.id, name: g.name }))} />
          </div>
        </Card>
      </div>
    </section>
  );
}

type Line = EditionView["budget"]["lines"][number];

/** A line with money already spent: is that all of it, or does its estimate still stand? */
function MoreToBuy({ run, pending, line }: { run: Run; pending: boolean; line: Line }) {
  if (line.key === "other" || line.realCents === null) return null;
  return (
    <label className="flex min-h-10 items-center gap-2 text-sm text-ink">
      <input type="checkbox" checked={!!line.moreToBuy} disabled={pending} onChange={(e) => void run({ type: "moreToBuy", lineKey: line.key, on: e.target.checked }, e.target.checked ? "La prévision reste partagée" : "Seules les dépenses comptent")} className="h-5 w-5!" />
      encore des achats à venir
    </label>
  );
}

function CostLine({ run, pending, cost, line }: { run: Run; pending: boolean; cost: EditionView["costs"][number]; line: Line }) {
  const [label, setLabel] = useState(cost.label);
  const [amount, setAmount] = useState(centsForInput(cost.cents));
  const [split, setSplit] = useState<Split>(cost.split);
  const dirty = label !== cost.label || amount !== centsForInput(cost.cents) || split !== cost.split;
  return (
    <form
      className="flex flex-wrap items-center gap-2 px-4 py-3"
      onSubmit={(e) => {
        e.preventDefault();
        void run({ type: "cost", id: cost.id, label, cents: amount, split }, "Poste enregistré");
      }}
    >
      <Input aria-label="Poste" value={label} onChange={(e) => setLabel(e.target.value)} className="min-w-36 flex-1 font-semibold" maxLength={60} />
      <Input aria-label={`Prévision : ${cost.label}`} value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className="w-28!" />
      <Select aria-label={`Partage : ${cost.label}`} value={split} onChange={(e) => setSplit(e.target.value as Split)} className="w-56!">
        {(Object.keys(SPLIT_LABEL) as Split[]).map((s) => (
          <option key={s} value={s}>
            {SPLIT_LABEL[s]}
          </option>
        ))}
      </Select>
      {line.realCents !== null && <Chip tone="warn">réel : {euros(line.realCents)}</Chip>}
      {line.plannedCents > 0 && <Chip>à avancer : {euros(line.plannedCents)}</Chip>}
      <MoreToBuy run={run} pending={pending} line={line} />
      {dirty && (
        <Button type="submit" variant="ghost" disabled={pending || !label.trim()}>
          Enregistrer
        </Button>
      )}
      <Remove label="Retirer" confirmLabel={`Retirer « ${cost.label} »`} onConfirm={() => void run({ type: "removeCost", id: cost.id })} />
    </form>
  );
}

function NewCost({ run, pending }: { run: Run; pending: boolean }) {
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  return (
    <form
      className="mt-3 flex flex-wrap gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run({ type: "cost", id: null, label, cents: amount, split: "equal" })) {
          setLabel("");
          setAmount("");
        }
      }}
    >
      <Input aria-label="Nouveau poste" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Un poste (la boulangerie…)" className="min-w-48 flex-1" maxLength={60} />
      <Input aria-label="Montant prévu" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" inputMode="decimal" className="w-28!" />
      <Button type="submit" variant="ghost" disabled={pending || !label.trim()}>
        Ajouter le poste
      </Button>
    </form>
  );
}

function Options({ view, run, pending }: P) {
  const [label, setLabel] = useState("");
  const [price, setPrice] = useState("");
  const o = view.budget.options;
  return (
    <div>
      <SectionTitle>🛏️ Les options</SectionTitle>
      <p className="mt-1 text-sm text-muted">Des façons de participer à des prix différents (chambre seule, chambre partagée…). Elles paient le poste partagé « selon l&apos;option de chacun ».</p>
      <label className="mt-2 flex min-h-11 items-center gap-2.5 text-sm text-ink">
        <input type="checkbox" checked={view.placeByNights} disabled={pending} onChange={(e) => void run({ type: "placeByNights", on: e.target.checked }, e.target.checked ? "Le lieu se paie selon les nuits passées" : "Le lieu se paie au prix plein")} className="h-5 w-5!" />
        Payer le lieu selon les nuits passées
      </label>
      {view.placeByNights && <p className="text-justify text-sm text-muted">Le prix d&apos;une option vaut pour tout le séjour : quelqu&apos;un qui dort une nuit sur deux en paie la moitié. Qui ne dort pas sur place ne prend pas d&apos;option.</p>}
      {o && (
        <p className={`mt-2 text-sm ${o.collectedCents < o.costCents ? "text-ink" : "text-muted"}`}>
          Les options rapportent {euros(o.collectedCents)} pour {euros(o.costCents)}
          {o.collectedCents < o.costCents ? ` : il manque ${euros(o.costCents - o.collectedCents)}.` : o.collectedCents > o.costCents ? ` : ${euros(o.collectedCents - o.costCents)} de trop.` : " : le compte est bon."}
        </p>
      )}
      <Card className="mt-3 divide-y divide-line-soft">
        {view.options.map((opt) => (
          <OptionLine key={opt.id} run={run} pending={pending} option={opt} count={view.guests.filter((g) => g.answer === "yes" && g.optionId === opt.id).length} />
        ))}
        <form
          className="flex flex-wrap gap-2 px-4 py-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run({ type: "option", id: null, label, priceCents: price })) {
              setLabel("");
              setPrice("");
            }
          }}
        >
          <Input aria-label="Nouvelle option" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Bâtiment A, chambre double" className="min-w-48 flex-1" maxLength={60} />
          <Input aria-label="Prix de l'option" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="76,00" inputMode="decimal" className="w-28!" />
          <Button type="submit" variant="ghost" disabled={pending || !label.trim()}>
            Ajouter l&apos;option
          </Button>
        </form>
      </Card>
    </div>
  );
}

function OptionLine({ run, pending, option, count }: { run: Run; pending: boolean; option: EditionView["options"][number]; count: number }) {
  const [label, setLabel] = useState(option.label);
  const [price, setPrice] = useState(centsForInput(option.priceCents));
  return (
    <form
      className="flex flex-wrap items-center gap-2 px-4 py-3"
      onSubmit={(e) => {
        e.preventDefault();
        void run({ type: "option", id: option.id, label, priceCents: price }, "Option enregistrée");
      }}
    >
      <Input aria-label="Option" value={label} onChange={(e) => setLabel(e.target.value)} className="min-w-48 flex-1" maxLength={60} />
      <Input aria-label={`Prix : ${option.label}`} value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className="w-28!" />
      <Chip>{count} choisi{count > 1 ? "s" : ""}</Chip>
      {(label !== option.label || price !== centsForInput(option.priceCents)) && (
        <Button type="submit" variant="ghost" disabled={pending}>
          Enregistrer
        </Button>
      )}
      <Remove label="Retirer" confirmLabel={`Retirer « ${option.label} »`} onConfirm={() => void run({ type: "removeOption", id: option.id })} />
    </form>
  );
}

function AccountLine({ view, run, pending, account: a }: P & { account: EditionView["budget"]["accounts"][number] }) {
  const g = view.guests.find((x) => x.id === a.guestId);
  const [received, setReceived] = useState(centsForInput(a.receivedCents));
  if (!g) return null;
  // Before the shopping they haven't done yet.
  const owedNow = Math.max(0, -(a.balanceCents + a.plannedCents));
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
      <Avatar name={g.name} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{g.name}</span>
        <span className="block text-xs text-muted">
          part {euros(a.dueCents)}
          {nightsNote(view, g.days) ? ` · ${nightsNote(view, g.days)}` : ""}
          {a.advancedCents ? ` · a avancé ${euros(a.advancedCents)}` : ""}
          {a.plannedCents ? ` · va avancer ${euros(a.plannedCents)}` : ""}
          {g.paidDeclared ? " · dit avoir payé" : ""}
          {g.reminded ? " · relancé·e" : ""}
        </span>
      </span>
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run({ type: "received", guestId: g.id, cents: received }, "Paiement noté");
        }}
      >
        <Input aria-label={`Reçu de ${g.name}`} value={received} onChange={(e) => setReceived(e.target.value)} inputMode="decimal" className="w-24!" />
        <Button type="submit" variant="ghost" disabled={pending || received === centsForInput(a.receivedCents)}>
          Reçu
        </Button>
        {a.balanceCents > 0 && !a.receivedCents && (
          <TextButton disabled={pending} onClick={() => void run({ type: "received", guestId: g.id, cents: centsForInput(a.dueCents - a.advancedCents - a.plannedCents) }, "Paiement noté")}>
            Tout reçu
          </TextButton>
        )}
        <span className={`w-28 text-right font-semibold tabular-nums ${a.balanceCents > 0 ? "text-ink" : "text-muted"}`}>{a.balanceCents > 0 ? `reste ${euros(a.balanceCents)}` : owedNow > 0 ? `à rendre ${euros(owedNow)}` : a.plannedCents > 0 ? "rien à verser" : "réglé ✓"}</span>
      </form>
    </div>
  );
}

// ───────── Réglages ─────────

function Settings({ view, run, pending }: P) {
  const [s, setS] = useState({ title: view.title, startsOn: view.startsOn, endsOn: view.endsOn, place: view.place, message: view.message, paymentInfo: view.paymentInfo, headcountOverride: view.headcountOverride ? String(view.headcountOverride) : "" });
  const [cohost, setCohost] = useState("");
  const set = (k: keyof typeof s) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setS({ ...s, [k]: e.target.value });
  const field = "flex flex-col gap-1.5 text-sm text-muted";
  return (
    <section className="flex flex-col gap-6">
      <Messages view={view} run={run} pending={pending} />

      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run({ type: "settings", ...s }, "Réglages enregistrés");
        }}
      >
        <label className={field}>
          Titre
          <Input value={s.title} onChange={set("title")} maxLength={80} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={field}>
            Du
            <Input type="date" value={s.startsOn} onChange={set("startsOn")} />
          </label>
          <label className={field}>
            Au
            <Input type="date" value={s.endsOn} onChange={set("endsOn")} />
          </label>
        </div>
        <label className={field}>
          Où
          <Input value={s.place} onChange={set("place")} maxLength={200} placeholder="Chez Marine et Arthur" />
        </label>
        <label className={field}>
          Le mot aux invités
          <Textarea value={s.message} onChange={set("message")} maxLength={2000} placeholder="Ramenez vos duvets !" />
        </label>
        <label className={field}>
          Comment payer
          <Input value={s.paymentInfo} onChange={set("paymentInfo")} maxLength={200} placeholder="Wero au 06 12 34 56 78 (Justine)" />
        </label>
        <label className={field}>
          Calculer les listes pour (personnes)
          <Input value={s.headcountOverride} onChange={set("headcountOverride")} inputMode="numeric" placeholder={`ceux qui ont dit oui (${view.guests.filter((g) => g.answer === "yes").length})`} className="w-56!" />
        </label>
        {view.modules.includes("presence") && view.meals.length > 1 ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-sm text-ink">Les repas où presque tous sont invités</span>
            <span className="text-justify text-xs text-muted">Les invités ajoutés ensuite n&apos;auront que ceux-là ; tu en ouvres d&apos;autres, invité par invité. Pour ceux qui sont déjà sur la liste, applique-le d&apos;un bouton.</span>
            <InviteGrid view={view} invited={view.coreMeals} openDays={view.coreDays} disabled={pending} onChange={(mealIds, days) => void run({ type: "coreMeals", mealIds, days })} />
            <Button type="button" variant="ghost" disabled={pending} className="self-start" onClick={() => void run({ type: "applyCore" }, "Invitations mises à jour")}>
              Appliquer aux {view.guests.length} invités déjà sur la liste
            </Button>
          </div>
        ) : (
          view.days.length > 2 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-sm text-ink">Les jours où presque tous sont invités</span>
              <span className="text-xs text-muted">Les invités ajoutés ensuite ne pourront choisir que ces jours-là ; tu en ouvres d&apos;autres, invité par invité.</span>
              <DayToggles days={view.days} value={view.coreDays} disabled={pending} onChange={(days) => void run({ type: "coreDays", days })} />
            </div>
          )
        )}
        <Button type="submit" disabled={pending} className="self-start">
          Enregistrer les réglages
        </Button>
      </form>

      <DayMeals view={view} run={run} pending={pending} />

      <div className="flex flex-col gap-2">
        <SectionTitle>🧩 Ce que ce nouvel an utilise</SectionTitle>
        <p className="text-sm text-muted">Chaque année est différente : éteins ce dont tu n&apos;as pas besoin, il disparaît pour tout le monde (ce qui était rempli est gardé).</p>
        {MODULES.map((m) => {
          const on = view.modules.includes(m.id);
          return (
            <label key={m.id} className="fete-tile fete-row">
              <input
                type="checkbox"
                checked={on}
                disabled={pending}
                onChange={() => void run({ type: "modules", modules: on ? view.modules.filter((x) => x !== m.id) : [...view.modules, m.id] }, on ? `${m.label} : éteint` : `${m.label} : allumé`)}
              />
              <span aria-hidden="true">{on ? "✅" : "⬜"}</span>
              <span className="text-sm">
                {m.label}
                <span className="block text-xs font-normal text-muted">{m.hint}</span>
              </span>
            </label>
          );
        })}
      </div>

      <div className="flex flex-col gap-3">
        <SectionTitle>🤝 Les organisateurs</SectionTitle>
        <p className="text-sm text-muted">
          {view.hostName}
          {view.cohosts.length ? `, ${view.cohosts.map((c) => c.name).join(", ")}` : ""} : ils modifient tout.
          {view.organizer ? " Pour en ajouter, la personne doit être membre du CLHUB et déjà sur la liste des invités." : ""}
        </p>
        {view.organizer && (
          <>
            {view.cohosts.map((c) => (
              <div key={c.memberId} className="flex items-center justify-between text-sm">
                {c.name}
                <TextButton disabled={pending} onClick={() => void run({ type: "cohost", memberId: c.memberId, on: false })}>
                  Retirer
                </TextButton>
              </div>
            ))}
            <form
              className="flex flex-wrap gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (await run({ type: "cohost", memberId: cohost, on: true })) setCohost("");
              }}
            >
              <Select aria-label="Co-organisateur" value={cohost} onChange={(e) => setCohost(e.target.value)} className="min-w-48 flex-1">
                <option value="">Un membre invité…</option>
                {view.guests
                  .filter((g) => g.isMember && g.token !== view.me?.token)
                  .map((g) => (
                    <option key={g.id} value={memberOf(view, g.id)}>
                      {g.name}
                    </option>
                  ))}
              </Select>
              <Button type="submit" variant="ghost" disabled={pending || !cohost}>
                Ajouter aux organisateurs
              </Button>
            </form>
          </>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t border-line-soft pt-4">
        <SectionTitle>🗑️ Supprimer</SectionTitle>
        {view.isHost ? (
          <div>
            <DeleteEditionButton code={view.code} title={view.title} guests={view.guests.length} answered={view.guests.filter((g) => g.answer !== "pending").length} />
          </div>
        ) : (
          <p className="text-sm text-muted">{view.hostName} l&apos;a créé : c&apos;est à {view.hostName} de le supprimer, ou à un admin du club.</p>
        )}
      </div>
    </section>
  );
}

const memberOf = (view: EditionView, guestId: string) => view.memberIds[guestId] ?? "";

