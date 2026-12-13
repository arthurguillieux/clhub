import type { Metadata } from "next";
import { isAdminModeActive } from "@/core/auth/admin";
import { getSession } from "@/core/auth/session";
import { PolePage } from "@/core/ui/components/PolePage";
import { poleById } from "@/core/ui/sections";
import { listForMember as newYears } from "@/modules/nouvel-an/data";
import { listMealsFor } from "@/modules/repas/data/meals";
import { RunningList, type Game, type Running } from "../jeux/games";

const tint = { color: poleById("retrouver").color, ink: poleById("retrouver").ink };
const POTLUCK: Game = { href: "/repas", icon: "repas", name: "Potluck", line: "", ...tint };
const NEW_YEAR: Game = { href: "/celebrer/nouvel-an", icon: "nouvelan", name: "Nouvel an", line: "", ...tint };

export const metadata: Metadata = { title: "Se retrouver" };

const DAY = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short", day: "numeric", month: "long" });

/** Se retrouver: what's coming, then the moments (potlucks, New Year) and the tools (calendar, shared expenses). */
export default async function Page() {
  const me = (await getSession())!.member.id;
  const [meals, nye] = await Promise.all([listMealsFor(me, await isAdminModeActive()), newYears(me)]);
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  const running: Running[] = [
    // The next three potlucks that concern me: an open one I'm not part of waits in the list.
    ...meals
      .filter((m) => m.upcoming && (m.mine || m.invited))
      .slice(0, 3)
      .map((m) => ({ key: `m-${m.id}`, game: POTLUCK, text: `${m.title} · ${DAY.format(new Date(`${m.date}T12:00:00Z`))}${m.mine ? " · tu organises" : ""}`, href: `/repas/${m.id}` })),
    ...nye.filter((e) => e.endsOn >= today).map((e) => ({ key: `n-${e.code}`, game: NEW_YEAR, text: `${e.title}${e.organizer ? " · tu organises" : " · tu es invité·e"}`, href: `/celebrer/nouvel-an/${e.code}` })),
  ];
  return (
    <PolePage
      pole="retrouver"
      groups={[
        { label: "Les moments", ids: ["repas", "nouvelan"] },
        { label: "Les outils", ids: ["agenda", "caisse"] },
      ]}
    >
      <RunningList running={running} />
    </PolePage>
  );
}
