"use client";

import { useActionState, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { FormField, Input, Select, Textarea } from "@/core/ui/components/Field";
import { KIND_LABELS, QUESTION_KINDS, type QuestionKind, type StoredQuestion } from "@/modules/quiz/domain/questions";
import { saveQuestionAction, type QuizState } from "../../actions";

const initial: QuizState = { status: "idle" };
const SLOTS = 8;

/** The « add » form: emptied (a fresh one) each time a question is added. */
export function NewQuestionForm({ quizId }: { quizId: string }) {
  const [n, setN] = useState(0);
  return <QuestionForm key={n} quizId={quizId} onAdded={() => setN((x) => x + 1)} />;
}

export function QuestionForm({ quizId, question, onAdded }: { quizId: string; question?: StoredQuestion; onAdded?: () => void }) {
  const [state, action, pending] = useActionState(async (prev: QuizState, formData: FormData) => {
    const r = await saveQuestionAction(quizId, question?.id ?? null, prev, formData);
    if (r.status === "saved" && !question) onAdded?.();
    return r;
  }, initial);
  const c = question?.config;
  const [kind, setKind] = useState<QuestionKind>(c?.kind ?? "qcm");

  const options = c?.kind === "qcm" ? c.options : [];
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormField label="La question *" htmlFor={`prompt-${question?.id ?? "new"}`}>
        <Textarea id={`prompt-${question?.id ?? "new"}`} name="prompt" required maxLength={300} rows={2} defaultValue={question?.prompt} />
      </FormField>
      <FormField label="Format de la réponse" htmlFor={`kind-${question?.id ?? "new"}`}>
        <Select id={`kind-${question?.id ?? "new"}`} name="kind" value={kind} onChange={(e) => setKind(e.target.value as QuestionKind)}>
          {QUESTION_KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_LABELS[k].name}
            </option>
          ))}
        </Select>
      </FormField>
      <p className="text-xs text-muted">{KIND_LABELS[kind].hint}</p>

      {kind === "qcm" && (
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-ink">Propositions (coche les bonnes réponses)</legend>
          {Array.from({ length: SLOTS }, (_, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="checkbox" name="correct" value={i} defaultChecked={options[i]?.correct} aria-label={`La proposition ${i + 1} est bonne`} className="size-5" />
              <Input name="option" maxLength={120} defaultValue={options[i]?.text} placeholder={i < 2 ? "Obligatoire" : "Facultatif"} aria-label={`Proposition ${i + 1}`} />
            </div>
          ))}
        </fieldset>
      )}
      {kind === "truefalse" && (
        <fieldset className="flex gap-6 text-sm text-ink">
          <legend className="mb-1 font-medium">L&apos;affirmation est…</legend>
          <label className="flex min-h-11 items-center gap-2">
            <input type="radio" name="answer" value="true" defaultChecked={c?.kind === "truefalse" && c.answer} /> Vraie
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input type="radio" name="answer" value="false" defaultChecked={c?.kind === "truefalse" && !c.answer} /> Fausse
          </label>
        </fieldset>
      )}
      {kind === "estimate" && (
        <div className="flex flex-wrap gap-4">
          <FormField label="Le nombre attendu *" htmlFor="est-answer">
            <Input id="est-answer" name="answer" inputMode="decimal" className="w-40" defaultValue={c?.kind === "estimate" ? String(c.answer) : ""} />
          </FormField>
          <FormField label="Unité (facultatif)" htmlFor="est-unit">
            <Input id="est-unit" name="unit" maxLength={20} className="w-32" placeholder="km, m, kg…" defaultValue={c?.kind === "estimate" ? (c.unit ?? "") : ""} />
          </FormField>
          <FormField label="Marge pour tout le score (%)" htmlFor="est-tol">
            <Input id="est-tol" name="tolerance" inputMode="decimal" className="w-32" placeholder="5" defaultValue={c?.kind === "estimate" ? String(Math.round(c.tolerance * 100)) : ""} />
          </FormField>
        </div>
      )}
      {kind === "text" && (
        <FormField label="Les réponses acceptées, une par ligne *" htmlFor="txt-answers">
          <Textarea id="txt-answers" name="answers" rows={3} defaultValue={c?.kind === "text" ? c.answers.join("\n") : ""} placeholder={"Paris\nVille de Paris"} />
        </FormField>
      )}
      {kind === "order" && (
        <FormField label="Les éléments dans le BON ordre, un par ligne *" htmlFor="ord-items">
          <Textarea id="ord-items" name="items" rows={5} defaultValue={c?.kind === "order" ? c.items.join("\n") : ""} placeholder={"Premier\nDeuxième\nTroisième"} />
        </FormField>
      )}

      <div className="flex flex-wrap gap-4">
        <FormField label="Points" htmlFor={`pts-${question?.id ?? "new"}`}>
          <Input id={`pts-${question?.id ?? "new"}`} name="points" inputMode="numeric" className="w-28" defaultValue={question?.points ?? 100} />
        </FormField>
        <FormField label="Temps (secondes, facultatif)" htmlFor={`lim-${question?.id ?? "new"}`}>
          <Input id={`lim-${question?.id ?? "new"}`} name="timeLimit" inputMode="numeric" className="w-28" placeholder="Sans limite" defaultValue={question?.timeLimit ?? ""} />
        </FormField>
      </div>

      <FormField label={question?.mediaKind && question.mediaKind !== "none" ? "Remplacer l'image ou l'extrait audio" : "Une image ou un extrait audio (facultatif, 30 s environ)"} htmlFor={`media-${question?.id ?? "new"}`}>
        <input id={`media-${question?.id ?? "new"}`} type="file" name="media" accept="image/*,audio/*" className="text-sm text-ink" />
      </FormField>
      {question?.mediaKind === "image" && question.mediaPath && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={question.mediaPath} alt="" className="max-h-40 w-auto self-start rounded-md" />
      )}
      {question?.mediaKind === "audio" && question.mediaPath && <audio controls src={question.mediaPath} className="w-full" />}
      {question && question.mediaKind !== "none" && (
        <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
          <input type="checkbox" name="removeMedia" value="1" />{" "}Retirer l&apos;image ou l&apos;extrait
        </label>
      )}

      {state.status === "error" && <p className="text-sm text-red-600">{state.message}</p>}
      {state.status === "saved" && <p className="text-sm text-green-700 dark:text-green-400">{state.message}</p>}
      <div>
        <Button type="submit" variant={question ? "ghost" : "primary"} disabled={pending}>
          {pending ? "Enregistrement…" : question ? "Enregistrer cette question" : "Ajouter la question"}
        </Button>
      </div>
    </form>
  );
}
