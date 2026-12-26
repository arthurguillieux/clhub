"use client";

import { useEffect, useState, type RefObject } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { openChestAction } from "../actions";
import { fromKey, installAll, pieceOfKey, WELCOME, type Chest } from "../domain/chests";
import { isBare } from "../domain/house";
import type { VillageData, VillageHome } from "../types";
import { reloadVillage, type loadEngine } from "./store";
import type { Decorating } from "./useDecorating";

type Portraits = typeof import("../engine/portraits");
type Engine = Awaited<ReturnType<typeof loadEngine>>;

interface Props {
  data: VillageData;
  mine: VillageHome;
  portraits: Portraits | null;
  engine: RefObject<Engine | null>;
  decor: Decorating;
  onDecorate: (where: "in" | "out") => void;
  onClose: () => void;
}

/** The chest at my door: its note, then its lid, then what it holds. */
export function ChestBody({ data, mine, portraits, engine, decor, onDecorate, onClose }: Props) {
  // The one being opened stays here once it no longer waits at the door.
  const [chest, setChest] = useState<Chest | null>(data.chests[0] ?? null);
  const [step, setStep] = useState<"shut" | "opening" | "open">("shut");
  const [kit, setKit] = useState(false);
  useEffect(() => {
    const e = engine.current;
    return () => e?.closeChest();
  }, [engine]);

  if (!chest)
    return (
      <>
        <h2 className="px-5 pt-4 pr-14 pb-3 font-display text-xl font-extrabold">Pas de coffre pour l&apos;instant</h2>
        <p className="px-5 pb-6 text-sm text-muted">Tu recevras une notification quand le prochain t&apos;attendra devant chez toi.</p>
      </>
    );

  const open = async () => {
    const bare = chest.id === WELCOME && isBare(mine.house);
    setStep("opening");
    engine.current?.openChest();
    // The lid takes its time, whatever the network does.
    const [ok] = await Promise.all([openChestAction(chest.id).catch(() => false), new Promise((r) => setTimeout(r, 1300))]);
    if (!ok) {
      engine.current?.closeChest();
      setStep("shut");
      toast("Le coffre ne s'est pas ouvert. Réessaie.");
      return;
    }
    await reloadVillage();
    setKit(bare);
    setStep("open");
  };
  const install = () => {
    if (decor.apply((h) => installAll(h, decor.gate, chest.pieces, data.festivity, kit), "Il n'y a plus de place pour tout ça.")) {
      toast("Tout est installé. Tu peux encore tout changer.");
      onClose();
    }
  };
  const next = data.chests.find((c) => c.id !== chest.id);
  const outside = chest.pieces.some((k) => k.startsWith("out:"));

  return (
    <>
      <h2 className="shrink-0 px-5 pt-4 pr-14 pb-2 font-display text-xl font-extrabold">{chest.title}</h2>
      <div data-keep={step === "shut" ? undefined : ""} className="min-h-0 overflow-y-auto px-5 pb-6">
        <p className="text-sm whitespace-pre-line text-muted">{chest.text}</p>
        {step !== "open" ? (
          <Button className="mt-4 min-h-12 px-6 text-base" disabled={step === "opening"} onClick={open}>
            {step === "opening" ? "Le coffre s'ouvre…" : "Ouvrir le coffre"}
          </Button>
        ) : (
          <>
            <p className="mt-4 text-sm text-muted">{kit ? "Tout est à toi, pour toujours. Installe-le toi-même, pièce par pièce, ou d'un seul coup." : "C'est à toi, pour toujours, et tu peux en poser autant que tu veux."}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => onDecorate(outside && !kit ? "out" : "in")}>Décorer moi-même</Button>
              <Button variant="ghost" onClick={install}>
                Tout installer pour moi
              </Button>
              {next && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    engine.current?.closeChest();
                    setChest(next);
                    setStep("shut");
                  }}
                >
                  Voir le coffre suivant
                </Button>
              )}
            </div>
            <ul aria-label="Dans le coffre" className="mt-4 grid grid-cols-4 gap-2 md:grid-cols-3">
              {kit && <Gift i={0} name={`${mine.house.store.length + mine.house.ystore.length} meubles et plantes`} src={portraits?.pieceThumb("in", "canape", 2) ?? null} />}
              {chest.pieces.map((key, i) => {
                const [where, k] = fromKey(key);
                return <Gift key={key} i={i + 1} name={pieceOfKey(key)?.n ?? ""} src={portraits?.pieceThumb(where, k) ?? null} />;
              })}
            </ul>
          </>
        )}
      </div>
    </>
  );
}

const Gift = ({ name, src, i }: { name: string; src: string | null; i: number }) => (
  <li className="vg-gift flex flex-col items-center rounded-xl border border-line bg-surface-raised p-1.5" style={{ animationDelay: `${Math.min(i, 14) * 90}ms` }}>
    {/* eslint-disable-next-line @next/next/no-img-element -- drawn here */}
    {src ? <img src={src} alt="" className="aspect-square w-full" /> : <span className="aspect-square w-full" />}
    <span className="text-center text-xs leading-tight">{name}</span>
  </li>
);
