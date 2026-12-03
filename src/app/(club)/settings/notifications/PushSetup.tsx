"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { PUSH_CATEGORIES, wantsPush } from "@/core/notifications/push-categories";
import { subscribePushAction, testPushAction, unsubscribePushAction, updatePushPrefsAction, type PushPrefsState } from "./actions";

export type Status = "checking" | "unsupported" | "ios-install" | "dev" | "denied" | "off" | "on";

export function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function deviceName(): string {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  return "Ordinateur";
}

/** Where this device stands: can it, does it already, and if not, why. */
export async function detect(): Promise<Status> {
  const ios = /iPhone|iPad/.test(navigator.userAgent);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (ios && !standalone) return "ios-install";
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) return "unsupported";
  if (process.env.NODE_ENV !== "production") return "dev";
  if (Notification.permission === "denied") return "denied";
  try {
    const reg = await navigator.serviceWorker.ready;
    return (await reg.pushManager.getSubscription()) ? "on" : "off";
  } catch {
    return "off";
  }
}

/**
 * « Sur cet appareil » : turning the club's notifications on for this phone or computer. On an
 * iPhone they only work in the app added to the home screen (Apple's rule), so Safari says how.
 */
export function PushSetup({ publicKey, devices, notifPrefs }: { publicKey: string; devices: number; notifPrefs: unknown }) {
  const [status, setStatus] = useState<Status>("checking");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [prefsState, prefsAction, prefsPending] = useActionState<PushPrefsState, FormData>(updatePushPrefsAction, { status: "idle" });

  useEffect(() => {
    detect().then(setStatus);
  }, []);

  function enable() {
    setMessage(null);
    start(async () => {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
        const json = sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
        const ok = await subscribePushAction({ endpoint: json.endpoint, p256dh: json.keys?.p256dh, auth: json.keys?.auth }, deviceName());
        setStatus(ok ? "on" : "off");
        if (!ok) setMessage("L'appareil n'a pas pu être enregistré. Réessaie.");
      } catch {
        setMessage("Ton navigateur a refusé l'inscription. Réessaie, ou dis-le via « Signaler un bug ».");
      }
    });
  }

  function disable() {
    setMessage(null);
    start(async () => {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await unsubscribePushAction(sub.endpoint);
        await sub.unsubscribe().catch(() => undefined);
      }
      setStatus("off");
    });
  }

  function test() {
    setMessage(null);
    start(async () => {
      const n = await testPushAction();
      setMessage(n > 0 ? `Notification d'essai envoyée (${n} appareil${n > 1 ? "s" : ""}).` : "Aucun appareil n'a pu la recevoir.");
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="text-sm">
        {status === "checking" && <p className="text-muted">Un instant…</p>}
        {status === "ios-install" && (
          <p className="text-ink">
            Sur iPhone, les notifications ne marchent que dans l&apos;appli. Dans Safari, touche <b>Partager</b> (le carré avec la flèche), puis <b>« Sur l&apos;écran d&apos;accueil »</b>. Ouvre ensuite le CLHUB depuis son icône et reviens ici.
          </p>
        )}
        {status === "unsupported" && <p className="text-muted">Ce navigateur ne sait pas recevoir de notifications. Essaie depuis ton téléphone.</p>}
        {status === "dev" && <p className="text-muted">Les notifications marchent sur le site en ligne (pas en développement).</p>}
        {status === "denied" && (
          <p className="text-ink">Les notifications du CLHUB sont bloquées sur cet appareil. Autorise-les dans les réglages du téléphone (ou du navigateur), puis reviens ici.</p>
        )}
        {status === "off" && <p className="text-ink">Les notifications ne sont pas activées sur cet appareil.</p>}
        {status === "on" && <p className="text-ink">✓ Activées sur cet appareil{devices > 1 ? ` (et ${devices - 1} autre${devices > 2 ? "s" : ""})` : ""}.</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        {status === "off" && (
          <Button type="button" onClick={enable} disabled={pending}>
            {pending ? "Activation…" : "Activer sur cet appareil"}
          </Button>
        )}
        {status === "on" && (
          <>
            <Button type="button" variant="ghost" onClick={test} disabled={pending}>
              M&apos;envoyer un essai
            </Button>
            <Button type="button" variant="ghost" onClick={disable} disabled={pending}>
              Désactiver sur cet appareil
            </Button>
          </>
        )}
      </div>
      {message && (
        <p aria-live="polite" className="text-sm text-muted">
          {message}
        </p>
      )}

      <form action={prefsAction} onChange={(e) => e.currentTarget.requestSubmit()} className="mt-2 flex flex-col gap-3">
        <p className="text-sm font-semibold text-ink">Ce qui arrive sur le téléphone</p>
        {PUSH_CATEGORIES.map((c) => (
          <label key={c.key} htmlFor={`push-${c.key}`} className="flex items-start gap-3 rounded-md border border-line p-3">
            <input id={`push-${c.key}`} type="checkbox" name={c.key} defaultChecked={wantsPush(notifPrefs, c.key)} className="mt-0.5 h-4 w-4 accent-primary" />
            <span>
              <span className="block text-sm font-semibold text-ink">{c.label}</span>
              <span className="block text-xs text-muted">{c.description}</span>
            </span>
          </label>
        ))}
        <p aria-live="polite" className="min-h-5 text-sm">
          {prefsPending ? <span className="text-muted">Enregistrement…</span> : prefsState.status === "success" ? <span className="text-green-700 dark:text-green-400">Enregistré ✓</span> : prefsState.status === "error" ? <span className="text-red-600 dark:text-red-400">{prefsState.message}</span> : null}
        </p>
      </form>
    </div>
  );
}
