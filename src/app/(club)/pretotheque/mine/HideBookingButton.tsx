"use client";

import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { hideMyBooking } from "./actions";

/** « Retirer » on a finished loan: off one's own list, the owner's history untouched. */
export function HideBookingButton({ bookingId, itemName }: { bookingId: string; itemName: string }) {
  return (
    <ConfirmDeleteButton
      quiet
      triggerLabel="Retirer de ma liste"
      question={`Retirer « ${itemName} » de ta liste ? Le propriétaire de l'objet garde son historique.`}
      confirmLabel="Retirer de ma liste"
      keepLabel="Garder"
      pendingLabel="Retrait…"
      onConfirm={() => hideMyBooking(bookingId)}
    />
  );
}
