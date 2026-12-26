"use client";

import { useActionState } from "react";
import { Button } from "@/core/ui/components/Button";
import { FormField, Input, Select, Textarea } from "@/core/ui/components/Field";
import { updateProfile, type ProfileFormState } from "./actions";

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const initialState: ProfileFormState = { status: "idle" };

export function ProfileForm({
  name,
  bio,
  phone,
  birthday,
  householdSize,
}: {
  name: string;
  bio: string | null;
  phone: string | null;
  /** « MM-DD » */
  birthday: string | null;
  householdSize: number;
}) {
  const [state, formAction, pending] = useActionState(updateProfile, initialState);
  const [month, day] = birthday ? birthday.split("-").map(Number) : [0, 0];

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <FormField label="Nom d'affichage" htmlFor="name">
        <Input id="name" name="name" defaultValue={name} required />
      </FormField>
      <FormField label="Bio" htmlFor="bio">
        <Textarea id="bio" name="bio" defaultValue={bio ?? ""} rows={3} />
      </FormField>
      <FormField label="Téléphone" htmlFor="phone">
        <Input id="phone" name="phone" type="tel" defaultValue={phone ?? ""} />
      </FormField>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium text-ink">Mon anniversaire (facultatif)</legend>
        <div className="flex gap-2">
          <div className="w-24 shrink-0">
          <Select name="birthDay" aria-label="Jour de ton anniversaire" defaultValue={day}>
            <option value={0}>Jour</option>
            {Array.from({ length: 31 }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </Select>
          </div>
          <Select name="birthMonth" aria-label="Mois de ton anniversaire" defaultValue={month}>
            <option value={0}>Mois</option>
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </Select>
        </div>
        <p className="text-xs text-muted">Sans l&apos;année. Le jour J, le club le saura.</p>
      </fieldset>
      <FormField label="Nombre de personnes derrière ce profil" htmlFor="householdSize">
        <Input
          id="householdSize"
          name="householdSize"
          type="number"
          min={1}
          max={10}
          defaultValue={householdSize}
        />
      </FormField>
      <p className="-mt-2 text-xs text-muted">
        Utilisé pour répartir les dépenses de la Caisse commune — un profil partagé comme « Marine et
        Arthur » compte pour 2.
      </p>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Enregistrement..." : "Enregistrer"}
      </Button>
      {state.status === "success" && (
        <p className="text-sm text-green-700 dark:text-green-400">Enregistré.</p>
      )}
      {state.status === "error" && (
        <p className="text-sm text-red-600 dark:text-red-400">{state.message}</p>
      )}
    </form>
  );
}
