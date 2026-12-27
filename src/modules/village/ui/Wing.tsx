"use client";

import { WINGS, hintOf, wingName } from "../domain/wings";
import type { VillageData } from "../types";

/** The sign in front of a wing that is still being built; `inside`: I am behind it, in front of the plans. */
export function WingBody({ id, inside = false, data }: { id: string; inside?: boolean; data: VillageData }) {
  const wing = WINGS.find((w) => w.id === id);
  if (!wing) return null;
  const founder = data.founders.find((f) => f.seat === wing.seat);
  const who = data.people.find((p) => p.id === founder?.id);
  const totem = founder?.totem ?? null;
  const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  return (
    <div className="vg-sign">
      <h2>{wingName(wing, totem)}</h2>
      <strong>{inside ? "Les plans" : "En construction"}</strong>
      <p>{inside ? "Ils sont encore blancs. Un socle sans statue, des vitraux sans dessin, deux salles de côté : tout est là, tout attend une idée. Fais le tour, imagine." : hintOf(wing, day, totem)}</p>
      {who && (
        <p>
          {who.id === data.me ? "C'est ton aile : tu choisis ce qu'on y trouvera." : `C'est l'aile de ${who.name}, et c'est ${who.name} qui choisira ce qu'on y trouvera.`}
          {!totem && (who.id === data.me ? " Il lui manque encore ton animal totem." : " Il lui manque encore son animal totem.")}
        </p>
      )}
    </div>
  );
}

/** The rooms of the museum that are still empty. */
export function WorksBody() {
  return (
    <div className="vg-sign">
      <h2>Les prochaines salles</h2>
      <strong>En construction</strong>
      <p>Les murs sont à moitié peints, et personne ne sait encore ce qu&apos;on y trouvera. Tu as une idée ? Dis-la au club.</p>
    </div>
  );
}
