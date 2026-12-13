"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Card } from "@/core/ui/components/Card";
import { Input, Select, Textarea } from "@/core/ui/components/Field";
import { MODULES } from "@/modules/nouvel-an/domain/template";
import { DeleteEditionButton } from "../DeleteEditionButton";
import { InviteGrid } from "../InviteGrid";
import { Invitation, News } from "../Messages";
import { Avatar } from "../fete";
import { DayToggles, Remove, dayLabel } from "../kit";
import { Opener, Row, field, rows, settings, type P } from "./bits";

/** One line per subject, each with its window. */
export function Settings({ view, run, pending }: P) {
  const p = { view, run, pending };
  const used = MODULES.filter((m) => view.modules.includes(m.id)).length;
  const ownMail = !!view.inviteText || !!view.inviteSubject || Object.keys(view.inviteLines).length > 0;
  const byMeal = view.modules.includes("presence") && view.meals.length > 1;
  return (
    <section className="flex flex-col gap-2.5">
      <Opener icon="🎉" title="L'évènement" end={[view.startsOn, view.endsOn].map((d) => dayLabel(d).replace(/^\S+ /, "")).join(" → ")}>
        {(close) => <Event {...p} onDone={close} />}
      </Opener>
      <Opener icon="✉️" title="Le mail d'invitation" end={ownMail ? "à ta façon" : "celui du CLHUB"}>
        <Invitation {...p} />
      </Opener>
      <Opener icon="📣" title="Envoyer une info aux invités">
        <News {...p} />
      </Opener>
      {view.modules.includes("budget") && (
        <Opener icon="💶" title="Comment payer" end={view.paymentInfo || "à écrire"}>
          {(close) => <HowToPay {...p} onDone={close} />}
        </Opener>
      )}
      {(byMeal || view.days.length > 2) && (
        <Opener icon="🙋" title="Qui est invité à quoi" end={byMeal ? (view.coreMeals.length === view.meals.length ? "tous les repas" : `${view.coreMeals.length} repas`) : view.coreDays ? `${view.coreDays.length} jours` : "tous les jours"}>
          <Core {...p} byMeal={byMeal} />
        </Opener>
      )}
      <Opener icon="🧩" title="Ce qu'on utilise cette année" end={`${used} sur ${MODULES.length}`}>
        <p className="text-sm text-muted">Éteins ce dont tu n&apos;as pas besoin&nbsp;: ça disparaît pour tout le monde, et ce qui était rempli est gardé.</p>
        {MODULES.map((m) => {
          const on = view.modules.includes(m.id);
          return (
            <label key={m.id} className="fete-tile fete-row">
              <input type="checkbox" checked={on} disabled={pending} onChange={() => void run({ type: "modules", modules: on ? view.modules.filter((x) => x !== m.id) : [...view.modules, m.id] }, on ? `${m.label} : éteint` : `${m.label} : allumé`)} />
              <span aria-hidden="true">{on ? "✅" : "⬜"}</span>
              <span className="text-sm">
                {m.label}
                <span className="block text-xs font-normal text-muted">{m.hint}</span>
              </span>
            </label>
          );
        })}
      </Opener>
      <Opener icon="🤝" title="Les organisateurs" end={String(view.cohosts.length + 1)}>
        <Organizers {...p} />
      </Opener>
      {view.me && (
        <a href={`/nouvel-an/${view.me.token}`} className="fete-line">
          <span aria-hidden="true">👀</span>
          Voir ma page d&apos;invité
          <span aria-hidden="true" className="ml-auto">
            ›
          </span>
        </a>
      )}
      <div className="mt-3 flex justify-center text-center">
        {view.isHost ? (
          <DeleteEditionButton code={view.code} title={view.title} guests={view.guests.length} answered={view.guests.filter((g) => g.answer !== "pending").length} />
        ) : (
          <p className="text-sm text-muted">Pour supprimer ce nouvel an, demande à {view.hostName}, qui l&apos;a créé, ou à un admin du club.</p>
        )}
      </div>
    </section>
  );
}

function Event({ view, run, pending, onDone }: P & { onDone: () => void }) {
  const [f, setF] = useState({ title: view.title, startsOn: view.startsOn, endsOn: view.endsOn, place: view.place, message: view.message });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(settings(view, f), "Évènement enregistré")) onDone();
      }}
    >
      <label className={field}>
        Titre
        <Input value={f.title} onChange={set("title")} maxLength={80} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className={field}>
          Du
          <Input type="date" value={f.startsOn} onChange={set("startsOn")} />
        </label>
        <label className={field}>
          Au
          <Input type="date" value={f.endsOn} onChange={set("endsOn")} />
        </label>
      </div>
      <label className={field}>
        Où
        <Input value={f.place} onChange={set("place")} maxLength={200} placeholder="Au gîte" />
      </label>
      <label className={field}>
        Le mot aux invités
        <Textarea value={f.message} onChange={set("message")} maxLength={2000} placeholder="Ramenez vos duvets !" />
      </label>
      <Button type="submit" disabled={pending || !f.title.trim()}>
        Enregistrer l&apos;évènement
      </Button>
    </form>
  );
}

function HowToPay({ view, run, pending, onDone }: P & { onDone: () => void }) {
  const [paymentInfo, setInfo] = useState(view.paymentInfo);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(settings(view, { paymentInfo }), "C'est enregistré")) onDone();
      }}
    >
      <label className={field}>
        Ce que les invités liront
        <Input aria-label="Comment payer" value={paymentInfo} onChange={(e) => setInfo(e.target.value)} maxLength={200} placeholder="Wero au 06… (à ton nom)" />
      </label>
      <Button type="submit" disabled={pending || paymentInfo === view.paymentInfo}>
        Enregistrer comment payer
      </Button>
    </form>
  );
}

function Core({ view, run, pending, byMeal }: P & { byMeal: boolean }) {
  if (!byMeal)
    return (
      <>
        <p className="text-sm text-muted">Les invités que tu ajoutes ensuite ne pourront choisir que ces jours-là. Pour une personne à part, passe par sa fiche.</p>
        <DayToggles days={view.days} value={view.coreDays} disabled={pending} onChange={(days) => void run({ type: "coreDays", days })} />
      </>
    );
  return (
    <>
      <p className="text-sm text-muted">Les repas ouverts à presque tous&nbsp;: les invités que tu ajoutes ensuite n&apos;auront que ceux-là. Pour une personne à part, passe par sa fiche.</p>
      <InviteGrid view={view} invited={view.coreMeals} openDays={view.coreDays} disabled={pending} onChange={(mealIds, days) => void run({ type: "coreMeals", mealIds, days })} />
      {view.guests.length > 0 && (
        <Button type="button" variant="ghost" disabled={pending} onClick={() => void run({ type: "applyCore" }, "Invitations mises à jour")}>
          L&apos;appliquer aussi à ceux déjà sur la liste ({view.guests.length})
        </Button>
      )}
    </>
  );
}

function Organizers({ view, run, pending }: P) {
  const [cohost, setCohost] = useState("");
  const may = view.guests.filter((g) => g.isMember && g.token !== view.me?.token && view.memberIds[g.id] !== view.hostMemberId && !view.cohosts.some((c) => c.memberId === view.memberIds[g.id]));
  return (
    <>
      <p className="text-sm text-muted">Les organisateurs peuvent tout modifier.</p>
      <Card className={rows}>
        <Row lead={<Avatar name={view.hostName} />} title={view.hostName} sub="a créé l'évènement" />
        {view.cohosts.map((c) => (
          <Row key={c.memberId} lead={<Avatar name={c.name} />} title={c.name} end={<Remove label="Retirer" confirmLabel={`Retirer ${c.name}`} onConfirm={() => run({ type: "cohost", memberId: c.memberId, on: false })} />} />
        ))}
      </Card>
      {may.length > 0 ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run({ type: "cohost", memberId: cohost, on: true }, "C'est fait")) setCohost("");
          }}
        >
          <Select aria-label="Co-organisateur" value={cohost} onChange={(e) => setCohost(e.target.value)}>
            <option value="">Un membre invité…</option>
            {may.map((g) => (
              <option key={g.id} value={view.memberIds[g.id]}>
                {g.name}
              </option>
            ))}
          </Select>
          <Button type="submit" disabled={pending || !cohost}>
            Ajouter aux organisateurs
          </Button>
        </form>
      ) : (
        <p className="text-sm text-muted">Pour en ajouter&nbsp;: la personne doit être membre du CLHUB et déjà sur la liste des invités.</p>
      )}
    </>
  );
}
