"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { authClient } from "@/core/auth/client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await authClient.signOut();
          router.push("/sign-in");
          router.refresh();
        })
      }
      className="min-h-11 rounded-full border border-red-600/50 px-4 text-sm font-semibold text-red-600 hover:bg-red-600/10 disabled:opacity-50 dark:border-red-400/50 dark:text-red-400"
    >
      {pending ? "Déconnexion…" : "Se déconnecter"}
    </button>
  );
}
