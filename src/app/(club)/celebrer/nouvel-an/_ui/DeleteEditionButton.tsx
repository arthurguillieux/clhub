"use client";

import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { deleteEditionAction } from "../actions";

/** « Supprimer ce nouvel an », after saying what goes with it. */
export function DeleteEditionButton({ code, title, guests, answered }: { code: string; title: string; guests: number; answered: number }) {
  return (
    <ConfirmDeleteButton
      triggerLabel="Supprimer ce nouvel an"
      question={`Supprimer « ${title} » ?`}
      detail={
        <p>
          Les invités ({guests}
          {answered > 0 ? `, dont ${answered} ${answered > 1 ? "ont" : "a"} répondu` : ""}), les missions, les listes, les repas, le budget et les paiements notés partent avec. On ne peut pas revenir en arrière. Les membres qui venaient sont prévenus ; les invités par mail, c&apos;est à toi de leur dire.
        </p>
      }
      confirmLabel="Supprimer le nouvel an"
      keepLabel="Garder le nouvel an"
      onConfirm={() => deleteEditionAction(code)}
    />
  );
}
