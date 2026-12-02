"use client";

import { useActionState } from "react";
import { Button } from "@/core/ui/components/Button";
import { unlockAdminAction, type UnlockAdminState } from "../../admin/actions";

export function AdminCodeForm() {
  const [state, action, pending] = useActionState<UnlockAdminState, FormData>(unlockAdminAction, { status: "idle" });
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="admin-code" className="text-sm font-medium text-ink">
        Code admin
      </label>
      <input
        id="admin-code"
        type="password"
        name="code"
        autoComplete="off"
        required
        autoFocus
        className="w-full rounded-md border border-line bg-surface-raised px-3 py-2 text-sm text-ink focus:ring-2 focus:ring-primary focus:outline-none"
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Vérification…" : "Entrer en mode admin"}
      </Button>
      {state.status === "error" && <p className="text-sm text-red-600 dark:text-red-400">{state.message}</p>}
    </form>
  );
}
