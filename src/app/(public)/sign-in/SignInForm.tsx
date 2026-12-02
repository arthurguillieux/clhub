"use client";

import { useState } from "react";
import { authClient } from "@/core/auth/client";
import { Button } from "@/core/ui/components/Button";
import { FormField, Input } from "@/core/ui/components/Field";

type State = { status: "idle" | "sent" | "error"; message?: string };

/**
 * Signing in: the address, then the mail. Its button signs in wherever it opens; its six-digit code
 * signs in right here — the way for an icon on an iPhone's home screen, whose memory isn't Safari's.
 */
export function SignInForm({ defaultEmail = "" }: { defaultEmail?: string }) {
  const [email, setEmail] = useState(defaultEmail);
  const [state, setState] = useState<State>({ status: "idle" });
  const [pending, setPending] = useState(false);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    const { error } = await authClient.signIn.magicLink({
      email,
      // Only used if this email is signing up for the first time — a
      // starting point, editable later from the member's own profile.
      name: email.split("@")[0] ?? email,
      callbackURL: "/bienvenue",
    });
    setPending(false);
    setState(error ? { status: "error", message: error.message } : { status: "sent" });
  }

  async function handleCode(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setCodeError(null);
    const { error } = await authClient.signIn.emailOtp({ email, otp: code.replace(/\D/g, ""), name: email.split("@")[0] ?? email });
    if (error) {
      setPending(false);
      setCodeError("Ce code ne marche pas, ou plus (il dure 15 minutes). Vérifie-le, ou redemande un lien.");
      return;
    }
    // A full load, so every part of the page sees the new session.
    window.location.assign("/bienvenue");
  }

  if (state.status === "sent") {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-center text-sm text-ink">Vérifie ta boîte mail : le lien arrive dans quelques instants.</p>
        <form onSubmit={handleCode} className="flex flex-col gap-3 rounded-xl border border-line p-4">
          <FormField label="Ou tape le code à 6 chiffres du mail" htmlFor="code">
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              className="text-center font-mono text-2xl tracking-[0.3em]"
            />
          </FormField>
          <p className="text-xs text-muted">Pratique si tu as ouvert le CLHUB depuis une icône sur ton écran d&apos;accueil : tu restes connecté dans l&apos;icône.</p>
          <Button type="submit" disabled={pending || code.replace(/\D/g, "").length !== 6}>
            {pending ? "Connexion…" : "Me connecter avec le code"}
          </Button>
          {codeError && <p className="text-sm text-red-600 dark:text-red-400">{codeError}</p>}
        </form>
        <button type="button" onClick={() => setState({ status: "idle" })} className="py-2 text-sm text-muted underline underline-offset-2 hover:text-ink">
          Me renvoyer un lien
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FormField label="Ton adresse mail" htmlFor="email">
        <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="toi@example.com" />
      </FormField>
      <Button type="submit" disabled={pending}>
        {pending ? "Envoi..." : "Recevoir mon lien de connexion"}
      </Button>
      {state.status === "error" && <p className="text-sm text-red-600 dark:text-red-400">{state.message}</p>}
    </form>
  );
}
