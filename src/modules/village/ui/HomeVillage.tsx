"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, LinkButton } from "@/core/ui/components/Button";
import { discoverVillageAction } from "../actions";
import type { Near } from "../engine/village";
import { VillageStage } from "./Stage";
import { loadEngine, reloadVillage, useVillageFailed, useVillageWorld } from "./store";
import { Titles } from "./Titles";

/** At the top of the home page: « Nouveauté » the first time, then the reveal, then the band for good. `now`: the surprise starts by itself (the button of the opening mail leads here). `trying`: an admin looking at it beforehand, as many times as they like. */
export function HomeVillage({ state, now, trying }: { state: "new" | "band"; now?: boolean; trying?: boolean }) {
  const [step, setStep] = useState<"new" | "reveal" | "band">(now && state === "new" ? "reveal" : state);
  // Only this once: not again if the page is reloaded.
  useEffect(() => {
    if (now) history.replaceState(history.state, "", "/");
  }, [now]);
  if (step === "band") return <Band />;
  return (
    <div className={trying ? "mt-3" : "mx-auto w-full max-w-2xl px-4 pt-6 sm:px-6"}>
      <button
        type="button"
        onClick={() => setStep("reveal")}
        onPointerEnter={warmUp}
        onFocus={warmUp}
        className="glow-box-primary inline-flex min-h-11 items-center gap-2 rounded-full border border-primary bg-primary/10 px-4 py-2 text-sm text-ink hover:bg-primary/20 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-ground focus-visible:outline-none"
      >
        <span aria-hidden="true">✨</span>
        <span>
          <b className="text-primary">Nouveauté</b> : Le village du CLHUB
        </span>
      </button>
      {step === "reveal" && <Reveal onClose={(seen) => setStep(seen && !trying ? "band" : "new")} />}
    </div>
  );
}

/** The finger is on the button: the engine is already on its way. */
const warmUp = () => {
  loadEngine().catch(() => {});
  void reloadVillage();
};

/** The whole screen, once: the village comes out of the ground, then what to do there. */
function Reveal({ onClose }: { onClose: (seen: boolean) => void }) {
  const world = useVillageWorld();
  const offline = useVillageFailed();
  const box = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<"wait" | "titles" | "end" | "fail">("wait");
  const seen = step === "titles" || step === "end";
  useEffect(() => {
    const d = box.current;
    if (d && !d.open) d.showModal();
  }, []);
  const bare = !!world?.homes.some((h) => !h.up && h.members.includes(world.me));
  const stuck = step === "fail" || (offline && !world);
  return (
    <dialog ref={box} aria-label="Le village du CLHUB" onClose={() => onClose(seen)} className={`fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-[#232a63] p-0 text-white ${step === "titles" ? "vg-revealing" : ""}`}>
      {!stuck && (
        <VillageStage
          world={world}
          scene="village"
          reveal
          className="absolute! inset-0"
          onShown={() => {
            setStep("titles");
            discoverVillageAction().catch(() => {}); // not noted: the button will simply be there again next time
          }}
          onFail={() => setStep("fail")}
        />
      )}
      {step === "wait" && !stuck && <p className="absolute inset-0 grid place-items-center bg-[#232a63] font-display text-lg font-extrabold">Le village arrive…</p>}
      {step === "titles" && <Titles onDone={() => setStep("end")} />}
      {(step === "end" || stuck) && (
        <div className="absolute inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] mx-auto max-w-md rounded-card border border-line bg-surface p-5 text-ink shadow-2xl">
          <h2 className="font-display text-xl font-extrabold">{stuck ? "Le village n'a pas pu s'ouvrir" : "Bienvenue au village"}</h2>
          <p className="mt-1.5 text-sm text-muted">
            {stuck
              ? "Vérifie ta connexion, puis réessaie. Si ça recommence, cet appareil n'affiche sans doute pas la 3D."
              : bare
                ? "Tout le club s'y retrouve autour de l'Agora. Si tu veux y avoir ta maison, choisis ton terrain."
                : "Tout le club y a sa place, et l'Agora est au milieu. Tu le retrouveras en haut de l'accueil."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {stuck ? (
              <>
                {!offline && <LinkButton href="/village">Voir la liste des maisons</LinkButton>}
                <Button variant="ghost" onClick={() => box.current?.close()}>
                  Fermer
                </Button>
              </>
            ) : (
              <>
                {bare ? (
                  <>
                    <LinkButton href="/village?terrain=1">
                      <span aria-hidden="true">🏡</span> Choisir mon terrain
                    </LinkButton>
                    <LinkButton href="/village" variant="ghost">
                      Me promener
                    </LinkButton>
                  </>
                ) : (
                  <>
                    <LinkButton href="/village?avatar=1">Créer mon avatar</LinkButton>
                    <LinkButton href="/village" variant="ghost">
                      Me promener
                    </LinkButton>
                  </>
                )}
                <Button variant="ghost" onClick={() => box.current?.close()}>
                  Plus tard
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}

/** The village along the top of the home page. Its place is kept while it loads; it goes where there is no 3D. */
function Band() {
  const router = useRouter();
  // The page first: the village is only fetched once the browser has nothing better to do.
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    if (typeof requestIdleCallback === "undefined") {
      const t = setTimeout(() => setCalm(true), 300);
      return () => clearTimeout(t);
    }
    const id = requestIdleCallback(() => setCalm(true), { timeout: 1500 });
    return () => cancelIdleCallback(id);
  }, []);
  const world = useVillageWorld(calm);
  const offline = useVillageFailed();
  const [none, setNone] = useState(false);
  const [near, setNear] = useState<Near>(null);
  const enter = (home: string | null) => router.push(home ? `/village?chez=${home}` : "/village");
  if (none || (offline && !world))
    return (
      <p className="mx-auto w-full max-w-2xl px-4 pt-4 sm:px-6">
        <Link href="/village" className="inline-flex min-h-11 items-center text-sm font-semibold text-muted hover:text-ink">
          Le village ›
        </Link>
      </p>
    );
  return (
    <section aria-label="Le village" className="vg-band relative h-[210px] border-b border-line-soft bg-[#8f8fc2] sm:h-[220px]">
      <VillageStage world={world} scene="band" className="h-full" onNear={setNear} onOpen={(what) => what.kind === "chest" && router.push("/village?coffre=1")} onEnter={enter} onFail={() => setNone(true)} />
      <button
        type="button"
        onClick={() => (near ? void loadEngine().then((e) => e.act()) : enter(null))}
        className="absolute top-5 right-3 inline-flex min-h-11 items-center rounded-full bg-[#0c0c14]/80 px-4 text-sm font-semibold text-white hover:bg-[#0c0c14] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
      >
        {near?.[0]?.n ?? "Entrer au village"}
      </button>
    </section>
  );
}
