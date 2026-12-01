"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Input, Label, Textarea } from "@/core/ui/components/Field";
import { PhotoInput } from "@/core/ui/components/PhotoInput";
import { SCOPES, SHELVES, creatorLabel, type RecoScope, type ShelfId } from "@/modules/recos/domain/shelves";
import { updateRecoAction, type RecoFormState } from "../../actions";
import { ShelfIcon } from "../../ShelfIcon";

export function EditRecoForm({
  reco,
  myNote,
}: {
  reco: { id: string; shelf: ShelfId; scope: RecoScope | null; title: string; creator: string | null; year: number | null; link: string | null; imagePath: string | null };
  /** Undefined when the person editing (the admin) doesn't recommend it themselves. */
  myNote: string | null | undefined;
}) {
  const [state, action, pending] = useActionState<RecoFormState, FormData>(updateRecoAction.bind(null, reco.id), { status: "idle" });
  const [shelf, setShelf] = useState<ShelfId>(reco.shelf);
  const [scope, setScope] = useState<RecoScope | null>(reco.scope);
  const [removeImage, setRemoveImage] = useState(false);
  const kinds = SCOPES[shelf];

  return (
    <form action={action} className="mt-6 flex flex-col gap-6">
      <fieldset>
        <legend className="text-sm font-medium text-ink">Rayon</legend>
        <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
          {SHELVES.map((s) => (
            <label
              key={s.id}
              className={`flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border px-1 py-2 text-center text-xs leading-tight font-semibold focus-within:ring-2 focus-within:ring-primary ${
                shelf === s.id ? "border-cat-bricolage bg-cat-bricolage/15 text-ink" : "border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              <input
                type="radio"
                name="shelf"
                value={s.id}
                checked={shelf === s.id}
                onChange={() => {
                  setShelf(s.id);
                  setScope(SCOPES[s.id]?.[0]?.id ?? null);
                }}
                className="sr-only"
              />
              <ShelfIcon shelf={s.id} size={24} className={shelf === s.id ? "text-cat-bricolage" : ""} />
              {s.name}
            </label>
          ))}
        </div>
      </fieldset>

      {kinds && (
        <fieldset>
          <legend className="text-sm font-medium text-ink">C’est…</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {kinds.map((k) => (
              <label key={k.id} className={`flex min-h-10 cursor-pointer items-center rounded-full px-4 text-sm font-semibold focus-within:ring-2 focus-within:ring-primary ${scope === k.id ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}>
                <input type="radio" name="scope" value={k.id} checked={scope === k.id} onChange={() => setScope(k.id)} className="sr-only" />
                {k.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">Le titre</Label>
        <Input id="title" name="title" required maxLength={300} defaultValue={reco.title} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_8rem]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="creator">{creatorLabel(shelf, scope)}</Label>
          <Input id="creator" name="creator" maxLength={300} defaultValue={reco.creator ?? ""} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="year">Année</Label>
          <Input id="year" name="year" inputMode="numeric" pattern="\d{4}" maxLength={4} defaultValue={reco.year ?? ""} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="link">Un lien (facultatif)</Label>
        <Input id="link" name="link" type="url" maxLength={2000} placeholder="https://…" defaultValue={reco.link ?? ""} />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-ink">L’image</span>
        {reco.imagePath && !removeImage && (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- the current cover */}
            <img src={reco.imagePath} alt="L'image actuelle" className="h-28 w-auto max-w-40 rounded-lg object-cover ring-1 ring-line" />
            <button type="button" onClick={() => setRemoveImage(true)} className="-my-1.5 py-1.5 text-xs font-semibold text-muted underline underline-offset-2 hover:text-ink">
              Retirer l’image
            </button>
          </div>
        )}
        <input type="hidden" name="removeImage" value={removeImage ? "1" : ""} />
        <PhotoInput name="photo" label={reco.imagePath && !removeImage ? "Changer l'image" : "Ajouter une image"} />
      </div>

      {myNote !== undefined && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="note">Pourquoi tu le recommandes ?</Label>
          <Textarea id="note" name="note" maxLength={2000} defaultValue={myNote ?? ""} />
        </div>
      )}

      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.message}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Enregistrement…" : "Enregistrer la fiche"}
        </Button>
        <Link href={`/recos/${reco.id}`} className="text-sm font-medium text-muted hover:text-ink">
          Laisser comme c’était
        </Link>
      </div>
    </form>
  );
}
