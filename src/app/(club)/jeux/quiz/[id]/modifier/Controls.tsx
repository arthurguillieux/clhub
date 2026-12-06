"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { FormField, Input, Textarea } from "@/core/ui/components/Field";
import { deleteQuestionAction, deleteQuizAction, moveQuestionAction, publishAction, unpublishAction, updateInfoAction, type QuizState } from "../../actions";
import { useActionState } from "react";

export function InfoForm({ quizId, title, description }: { quizId: string; title: string; description: string | null }) {
  const [state, action, pending] = useActionState(updateInfoAction.bind(null, quizId), { status: "idle" } as QuizState);
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormField label="Titre" htmlFor="q-title">
        <Input id="q-title" name="title" required maxLength={120} defaultValue={title} />
      </FormField>
      <FormField label="Présentation" htmlFor="q-desc">
        <Textarea id="q-desc" name="description" rows={2} maxLength={400} defaultValue={description ?? ""} />
      </FormField>
      {state.status === "error" && <p className="text-sm text-red-600">{state.message}</p>}
      {state.status === "saved" && <p className="text-sm text-green-700 dark:text-green-400">{state.message}</p>}
      <div>
        <Button type="submit" variant="ghost" disabled={pending}>
          Enregistrer le titre
        </Button>
      </div>
    </form>
  );
}

export function MoveButtons({ quizId, questionId, first, last }: { quizId: string; questionId: string; first: boolean; last: boolean }) {
  const [pending, start] = useTransition();
  const move = (dir: -1 | 1) => start(() => moveQuestionAction(quizId, questionId, dir));
  return (
    <span className="flex gap-1">
      <button type="button" disabled={first || pending} onClick={() => move(-1)} className="min-h-11 min-w-11 rounded-md border border-line text-sm disabled:opacity-30" aria-label="Monter la question">
        ↑
      </button>
      <button type="button" disabled={last || pending} onClick={() => move(1)} className="min-h-11 min-w-11 rounded-md border border-line text-sm disabled:opacity-30" aria-label="Descendre la question">
        ↓
      </button>
    </span>
  );
}

export function DeleteQuestion({ quizId, questionId }: { quizId: string; questionId: string }) {
  return <ConfirmDeleteButton question="Supprimer cette question ?" confirmLabel="Supprimer la question" onConfirm={() => deleteQuestionAction(quizId, questionId)} />;
}

export function PublishBar({ quizId, published, locked }: { quizId: string; published: boolean; locked: boolean }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        {published ? (
          !locked && (
            <Button type="button" variant="ghost" disabled={pending} onClick={() => start(() => unpublishAction(quizId))}>
              Repasser en brouillon
            </Button>
          )
        ) : (
          <Button
            type="button"
            variant="accent"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await publishAction(quizId);
                setMessage(r.ok ? null : r.message);
              })
            }
          >
            Publier le quiz
          </Button>
        )}
        <ConfirmDeleteButton question="Supprimer ce quiz, ses questions et tous les scores ?" confirmLabel="Supprimer le quiz" triggerLabel="Supprimer le quiz" onConfirm={() => deleteQuizAction(quizId)} />
      </div>
      {message && <p className="text-sm text-red-600">{message}</p>}
    </div>
  );
}
