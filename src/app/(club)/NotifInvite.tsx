"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { detect, deviceName, keyBytes, type Status } from "./settings/notifications/PushSetup";
import { subscribePushAction, testPushAction } from "./settings/notifications/actions";

const LATER_KEY = "clhub_notifs_plus_tard";
const LATER_MS = 14 * 24 * 3600_000;

/**
 * On the home page, for a device without the club's notifications: what they're for, and one
 * button to turn them on here (with a test one to see it work). « Plus tard » puts it away for two
 * weeks; on an iPhone in Safari, how to add the app first. Nothing once they're on, or blocked.
 */
export function NotifInvite({ publicKey }: { publicKey: string }) {
  const [status, setStatus] = useState<Status | "done" | "hidden">("checking");
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    void detect().then((s) => {
      const later = Number(window.localStorage.getItem(LATER_KEY) ?? 0);
      setStatus(Date.now() - later < LATER_MS ? "hidden" : s);
    });
  }, []);

  if (status !== "off" && status !== "ios-install" && status !== "done") return null;

  function enable() {
    setProblem(null);
    start(async () => {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("hidden");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
        const json = sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
        if (await subscribePushAction({ endpoint: json.endpoint, p256dh: json.keys?.p256dh, auth: json.keys?.auth }, deviceName())) {
          setStatus("done");
          await testPushAction();
        } else setProblem("Ton téléphone n'a pas pu être enregistré. Réessaie dans un moment.");
      } catch {
        setProblem("Ton navigateur a refusé. Réessaie depuis Paramètres › Notifications.");
      }
    });
  }

  function later() {
    window.localStorage.setItem(LATER_KEY, String(Date.now()));
    setStatus("hidden");
  }

  if (status === "done") {
    return (
      <p role="status" className="mt-6 rounded-card border border-primary/40 bg-primary/10 p-4 text-sm font-semibold text-ink">
        ✓ C&apos;est activé ! Une notification d&apos;essai arrive. Tu choisis lesquelles tu reçois dans{" "}
        <Link href="/settings/notifications" className="text-primary underline underline-offset-2">
          Paramètres › Notifications
        </Link>
        .
      </p>
    );
  }

  return (
    <section aria-label="Les notifications" className="mt-6 rounded-card border border-primary/40 bg-surface p-4">
      <p className="font-display text-base font-extrabold text-ink">🔔 Les notifs du CLHUB, ça vaut le coup</p>
      <p className="mt-1.5 text-sm text-ink/90 [text-align:justify] hyphens-auto">
        Ton téléphone te prévient seulement de ce qui te concerne : quelqu&apos;un veut t&apos;emprunter un objet ou s&apos;intéresse à ton don, on t&apos;invite à un potluck, c&apos;est la
        veille d&apos;une soirée, le club a une annonce. Pas de pub, pas de flot : tu choisis lesquelles dans les paramètres, et tu coupes tout en un geste.
      </p>
      {status === "ios-install" ? (
        <p className="mt-2 text-sm text-ink [text-align:justify] hyphens-auto">
          Sur iPhone, elles ne marchent que dans l&apos;appli : dans Safari, touche <b>Partager</b> (le carré avec la flèche), puis <b>« Sur l&apos;écran d&apos;accueil »</b>, et ouvre le CLHUB depuis son icône.
        </p>
      ) : null}
      {problem && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{problem}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {status === "off" && (
          <button type="button" onClick={enable} disabled={pending} className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-bold text-black disabled:opacity-60">
            {pending ? "Activation…" : "Activer les notifications"}
          </button>
        )}
        <button type="button" onClick={later} className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm font-semibold text-ink hover:bg-surface-raised">
          Plus tard
        </button>
      </div>
    </section>
  );
}
