"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { toast } from "@/core/ui/components/Toaster";
import { DUEL_GAMES, type DuelGame } from "@/modules/duel/domain/engine";
import { bannersAction, foldBannerAction, plantBannerAction } from "../actions";
import type { Banner } from "../data/circle";

/** Those that are up in the ring, asked for on the way there. */
export function useBanners(near: boolean) {
  const [banners, setBanners] = useState<Banner[] | null>(null);
  const reload = useCallback(() => bannersAction().then(setBanners, () => {}), []);
  useEffect(() => {
    if (near) void reload();
  }, [near, reload]);
  return { banners, reload };
}

const GAMES = Object.entries(DUEL_GAMES) as [DuelGame, (typeof DUEL_GAMES)[DuelGame]][];

/** In the ring: someone to challenge, at a game of the club; then the banners that are up. */
export function CircleBody({ me, people, banners, onChanged }: { me: string; people: { id: string; name: string }[]; banners: Banner[]; onChanged: () => Promise<void> }) {
  const [who, setWho] = useState("");
  const [game, setGame] = useState<DuelGame>("puissance4");
  const [pending, start] = useTransition();
  const plant = () =>
    start(async () => {
      const done = await plantBannerAction(who, game).catch(() => ({ ok: false as const, message: "Le défi n'est pas parti. Vérifie ta connexion, puis réessaie." }));
      if (!done.ok) return void toast(done.message);
      const name = people.find((p) => p.id === who)?.name;
      setWho("");
      await onChanged();
      toast(`Ta bannière est plantée. ${name} est au courant.`);
    });
  return (
    <div className="vg-grimoire vg-circle">
      <h2>Le Cercle</h2>
      <p>Plante ta bannière pour défier quelqu&apos;un à un jeu du club. Vos deux bannières restent levées, devant tout le monde, jusqu&apos;à la fin de la partie.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (who) plant();
        }}
      >
        <label htmlFor="vg-circle-who">Qui défies-tu ?</label>
        <select id="vg-circle-who" value={who} onChange={(e) => setWho(e.target.value)}>
          <option value="">Choisis quelqu&apos;un</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <fieldset>
          <legend>À quel jeu ?</legend>
          {GAMES.map(([k, g]) => (
            <button key={k} type="button" aria-pressed={game === k} onClick={() => setGame(k)}>
              {g.name}
            </button>
          ))}
        </fieldset>
        <Button type="submit" disabled={!who || pending}>
          Planter ma bannière
        </Button>
      </form>
      {banners.length > 0 && (
        <>
          <h3>Les bannières levées</h3>
          <ul>
            {banners.map((b) => {
              const mine = b.host.id === me || b.guest.id === me;
              return (
                <li key={b.id}>
                  <span>
                    <b>{b.host.id === me ? `Tu défies ${b.guest.name}` : b.guest.id === me ? `${b.host.name} te défie` : `${b.host.name} défie ${b.guest.name}`}</b> {b.at}
                    <small>{b.on ? "La partie est en cours." : b.guest.id === me ? "À toi de répondre." : `On attend la réponse de ${b.guest.name}.`}</small>
                  </span>
                  {mine && (b.on || b.guest.id === me) && <Link href={`/jeux/duel/${b.id}`}>{b.on ? "Aller jouer" : "Répondre au défi"}</Link>}
                  {b.host.id === me && !b.on && (
                    <ConfirmDeleteButton
                      triggerLabel="Reprendre ma bannière"
                      question={`Reprendre ta bannière ? Le défi à ${b.guest.name} est retiré.`}
                      confirmLabel="Reprendre ma bannière"
                      keepLabel="La laisser"
                      pendingLabel="Un instant…"
                      onConfirm={async () => {
                        if (!(await foldBannerAction(b.id).catch(() => false))) toast("La bannière n'a pas pu être reprise.");
                        await onChanged();
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
