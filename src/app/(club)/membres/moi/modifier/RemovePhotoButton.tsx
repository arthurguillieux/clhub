"use client";

import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { toast } from "@/core/ui/components/Toaster";
import { removeAvatar } from "../../../settings/actions";

export function RemovePhotoButton() {
  return (
    <ConfirmDeleteButton
      quiet
      triggerLabel="Retirer ma photo"
      question="Retirer ta photo ? Tes initiales la remplacent."
      confirmLabel="Retirer ma photo"
      keepLabel="Garder ma photo"
      pendingLabel="Retrait…"
      onConfirm={async () => {
        await removeAvatar();
        toast("Photo retirée");
      }}
    />
  );
}
