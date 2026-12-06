"use client";

import { useActionState } from "react";
import { Button } from "@/core/ui/components/Button";
import { FormField, Input, Textarea } from "@/core/ui/components/Field";
import { createQuizAction, type QuizState } from "../actions";

const initial: QuizState = { status: "idle" };

export function NewQuizForm() {
  const [state, action, pending] = useActionState(createQuizAction, initial);
  return (
    <form action={action} className="flex flex-col gap-5">
      <FormField label="Titre du quiz *" htmlFor="title">
        <Input id="title" name="title" required maxLength={120} placeholder="Les années 90, Géographie de la France…" />
      </FormField>
      <FormField label="Un mot pour présenter le quiz" htmlFor="description">
        <Textarea id="description" name="description" maxLength={400} rows={2} />
      </FormField>
      {state.status === "error" && <p className="text-sm text-red-600">{state.message}</p>}
      <div>
        <Button type="submit" variant="accent" disabled={pending}>
          {pending ? "Création…" : "Créer le quiz et ajouter des questions"}
        </Button>
      </div>
    </form>
  );
}
