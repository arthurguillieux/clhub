"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Card } from "@/core/ui/components/Card";
import type { EditionView } from "@/modules/nouvel-an/data";
import { deliveryOf, type Delivery } from "@/modules/nouvel-an/domain/delivery";
import { nyeMailEvents } from "../../actions";
import { Avatar } from "../fete";
import { Pill, rows } from "./bits";

const COLOURS: Record<Delivery["state"], string> = { failed: "var(--accent)", left: "var(--cat-jeux)", other: "var(--cat-menage)", arrived: "var(--primary)" };
const DAY = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" });
const ORDER: Delivery["state"][] = ["failed", "left", "other", "arrived"];

/** Person by person, what became of the invitation: what didn't leave comes first. */
export function Mails({ view }: { view: EditionView }) {
  const [events, setEvents] = useState<Record<string, string> | null>(null);
  const [checked, setChecked] = useState<"no" | "yes" | "unreadable">("no");
  const ask = useCallback(
    () =>
      nyeMailEvents(view.code).then(
        (r) => {
          setEvents(r);
          setChecked(r ? "yes" : "unreadable");
        },
        () => setChecked("unreadable"),
      ),
    [view.code],
  );
  useEffect(() => {
    void ask();
  }, [ask]);
  const list = view.guests
    .map((g) => ({ g, d: deliveryOf({ ...g, event: events?.[g.id] ?? null, opened: g.openedAt && DAY.format(new Date(g.openedAt)) }) }))
    .filter((x): x is { g: (typeof view.guests)[number]; d: Delivery } => !!x.d)
    .sort((a, b) => ORDER.indexOf(a.d.state) - ORDER.indexOf(b.d.state));
  return (
    <>
      <Card className={rows}>
        {list.map(({ g, d }) => (
          <div key={g.id} className="fete-item">
            <Avatar name={g.name} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.92rem] font-bold text-ink">{g.name}</span>
              <span className="block text-xs text-muted first-letter:uppercase">{d.detail}</span>
            </span>
            <Pill colour={COLOURS[d.state]}>{d.words}</Pill>
          </div>
        ))}
      </Card>
      {checked === "unreadable" ? (
        <p className="text-sm text-muted">Le CLHUB sait si un mail est parti, mais ne peut pas vérifier son arrivée pour l&apos;instant.</p>
      ) : (
        <Button
          type="button"
          variant="ghost"
          disabled={checked === "no"}
          onClick={() => {
            setChecked("no");
            void ask();
          }}
        >
          {checked === "no" ? "Vérification…" : "Vérifier à nouveau"}
        </Button>
      )}
    </>
  );
}
