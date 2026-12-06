/**
 * Quiz questions: what an author can write, what a player sees, and how an answer is marked.
 * Pure — the pages, the actions and the tests share it. A question has a format of answer (`kind`)
 * and, apart from that, may carry a picture or an audio clip (`media`): « reconnaître une image »
 * is a question with a picture and a free answer or a choice.
 */

export const QUESTION_KINDS = ["qcm", "truefalse", "estimate", "text", "order"] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];
export const isQuestionKind = (v: unknown): v is QuestionKind => typeof v === "string" && (QUESTION_KINDS as readonly string[]).includes(v);

export const KIND_LABELS: Record<QuestionKind, { name: string; hint: string }> = {
  qcm: { name: "Choix multiple", hint: "Une ou plusieurs bonnes réponses parmi 2 à 8 propositions." },
  truefalse: { name: "Vrai ou faux", hint: "Une affirmation, vraie ou fausse." },
  estimate: { name: "Estimation", hint: "Un nombre : plus on s'en approche, plus on marque de points." },
  text: { name: "Réponse libre", hint: "On écrit la réponse ; les fautes de frappe et les accents sont pardonnés." },
  order: { name: "Remettre dans l'ordre", hint: "Des éléments mélangés à classer (dates, tailles, étapes…)." },
};

export type MediaKind = "none" | "image" | "audio";

export type QuestionConfig =
  | { kind: "qcm"; options: { text: string; correct: boolean }[] }
  | { kind: "truefalse"; answer: boolean }
  | { kind: "estimate"; answer: number; unit: string | null; tolerance: number }
  | { kind: "text"; answers: string[] }
  | { kind: "order"; items: string[] };

export interface QuestionDraft {
  prompt: string;
  points: number;
  /** Seconds to answer (soft in a solo game, the clock of a soirée); null: no clock. */
  timeLimit: number | null;
  config: QuestionConfig;
}

export interface StoredQuestion extends QuestionDraft {
  id: string;
  mediaKind: MediaKind;
  mediaPath: string | null;
}

/** What a player sends back. */
export type Answer = number[] | boolean | number | string | string[];

const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** A form's raw fields into a draft, or the sentence telling the author what is missing. */
export function parseDraft(raw: Record<string, unknown>): { ok: true; draft: QuestionDraft } | { ok: false; message: string } {
  const prompt = clean(raw.prompt, 300);
  if (!prompt) return { ok: false, message: "Écris la question." };
  const kind = raw.kind;
  if (!isQuestionKind(kind)) return { ok: false, message: "Choisis le format de réponse." };
  const pointsRaw = Number(raw.points);
  const points = Number.isFinite(pointsRaw) && pointsRaw >= 1 ? Math.min(1000, Math.round(pointsRaw)) : 100;
  const limitRaw = raw.timeLimit === "" || raw.timeLimit == null ? null : Number(raw.timeLimit);
  const timeLimit = limitRaw !== null && Number.isFinite(limitRaw) && limitRaw >= 5 ? Math.min(300, Math.round(limitRaw)) : null;

  let config: QuestionConfig;
  switch (kind) {
    case "qcm": {
      const texts = Array.isArray(raw.options) ? (raw.options as unknown[]) : [];
      const correct = new Set(Array.isArray(raw.correct) ? (raw.correct as unknown[]).map(Number) : []);
      const options: { text: string; correct: boolean }[] = [];
      texts.forEach((t, i) => {
        const text = clean(t, 120);
        if (text) options.push({ text, correct: correct.has(i) });
      });
      if (options.length < 2) return { ok: false, message: "Il faut au moins deux propositions." };
      if (options.length > 8) return { ok: false, message: "Huit propositions au plus." };
      if (new Set(options.map((o) => normalize(o.text))).size < options.length) return { ok: false, message: "Deux propositions sont identiques." };
      if (!options.some((o) => o.correct)) return { ok: false, message: "Coche au moins une bonne réponse." };
      if (options.every((o) => o.correct)) return { ok: false, message: "Toutes les propositions ne peuvent pas être bonnes." };
      config = { kind, options };
      break;
    }
    case "truefalse":
      if (raw.answer !== true && raw.answer !== false && raw.answer !== "true" && raw.answer !== "false") return { ok: false, message: "Dis si l'affirmation est vraie ou fausse." };
      config = { kind, answer: raw.answer === true || raw.answer === "true" };
      break;
    case "estimate": {
      const answer = Number(String(raw.answer ?? "").replace(",", ".").replace(/\s/g, ""));
      if (raw.answer === "" || raw.answer == null || !Number.isFinite(answer)) return { ok: false, message: "Écris le nombre attendu." };
      const tolRaw = Number(String(raw.tolerance ?? "").replace(",", "."));
      // A percentage of the answer, 5 % unless the author says otherwise.
      const tolerance = Number.isFinite(tolRaw) && raw.tolerance !== "" && raw.tolerance != null ? Math.min(50, Math.max(0, tolRaw)) / 100 : 0.05;
      config = { kind, answer, unit: clean(raw.unit, 20) || null, tolerance };
      break;
    }
    case "text": {
      const lines = (Array.isArray(raw.answers) ? (raw.answers as unknown[]) : String(raw.answers ?? "").split("\n")).map((a) => clean(a, 100)).filter(Boolean);
      if (!lines.length) return { ok: false, message: "Écris la bonne réponse (et ses variantes, une par ligne)." };
      config = { kind, answers: [...new Set(lines)].slice(0, 10) };
      break;
    }
    case "order": {
      const items = (Array.isArray(raw.items) ? (raw.items as unknown[]) : String(raw.items ?? "").split("\n")).map((a) => clean(a, 80)).filter(Boolean);
      if (items.length < 3) return { ok: false, message: "Il faut au moins trois éléments, dans le bon ordre." };
      if (items.length > 8) return { ok: false, message: "Huit éléments au plus." };
      if (new Set(items.map(normalize)).size < items.length) return { ok: false, message: "Deux éléments sont identiques." };
      config = { kind, items };
      break;
    }
  }
  return { ok: true, draft: { prompt, points, timeLimit, config } };
}

/** « L'Étoile  du Nord ! » → « etoile du nord »: no accent, no case, no article, no punctuation. */
export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[œ]/g, "oe")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/^(?:(?:le|la|les|un|une|des|the|l|d)\s+)+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function distance(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]!;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j]!;
      prev[j] = Math.min(prev[j]! + 1, prev[j - 1]! + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return prev[b.length]!;
}

/** A typed answer against the accepted ones: spaces don't matter (« Di Caprio »), and a typo is pardoned on a longer word. */
export function textMatches(typed: string, accepted: string[]): boolean {
  const t = normalize(typed).replace(/ /g, "");
  if (!t) return false;
  return accepted.some((a) => {
    const n = normalize(a).replace(/ /g, "");
    if (!n) return false;
    const allowed = n.length <= 4 ? 0 : n.length <= 8 ? 1 : 2;
    return distance(t, n) <= allowed;
  });
}

export interface Marked {
  /** Points won, between 0 and the question's points. */
  points: number;
  /** All of it: the right answer. */
  correct: boolean;
  /** The answer, in words, to show once it's marked. */
  expected: string;
}

const num = (n: number) => String(Math.round(n * 1e6) / 1e6).replace(".", ",");

/** An answer marked. A malformed one is just a wrong one. */
export function mark(q: Pick<QuestionDraft, "points" | "config">, answer: unknown): Marked {
  const c = q.config;
  const give = (fraction: number, expected: string): Marked => {
    const f = Math.max(0, Math.min(1, fraction));
    return { points: Math.round(q.points * f), correct: f >= 1, expected };
  };
  switch (c.kind) {
    case "qcm": {
      const right = c.options.flatMap((o, i) => (o.correct ? [i] : []));
      const expected = right.map((i) => c.options[i]!.text).join(" · ");
      const picked = Array.isArray(answer) ? [...new Set((answer as unknown[]).map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < c.options.length))] : [];
      const good = picked.filter((i) => right.includes(i)).length;
      const wrong = picked.length - good;
      // The exact set: everything. Otherwise a share for each right pick, minus each wrong one.
      return give(good === right.length && wrong === 0 ? 1 : right.length > 1 ? (good - wrong) / right.length : 0, expected);
    }
    case "truefalse":
      return give(answer === c.answer ? 1 : 0, c.answer ? "Vrai" : "Faux");
    case "estimate": {
      const x = typeof answer === "number" ? answer : Number(String(answer ?? "").replace(",", "."));
      const expected = `${num(c.answer)}${c.unit ? ` ${c.unit}` : ""}`;
      if (!Number.isFinite(x)) return give(0, expected);
      const error = Math.abs(x - c.answer) / Math.max(Math.abs(c.answer), 1e-9);
      if (c.answer === 0 ? x === 0 : error <= c.tolerance) return give(1, expected);
      // Down to nothing at 50 % off, in a straight line.
      return give(c.answer === 0 ? 0 : 1 - (error - c.tolerance) / (0.5 - c.tolerance), expected);
    }
    case "text":
      return give(typeof answer === "string" && textMatches(answer, c.answers) ? 1 : 0, c.answers[0]!);
    case "order": {
      const given = Array.isArray(answer) ? (answer as unknown[]).map((s) => normalize(String(s))) : [];
      const want = c.items.map(normalize);
      const expected = c.items.join(" → ");
      if (given.length !== want.length || new Set(given).size !== want.length) return give(0, expected);
      const inPlace = want.filter((w, i) => given[i] === w).length;
      return give(inPlace === want.length ? 1 : (inPlace / want.length) * 0.5, expected);
    }
  }
}

/** A seeded shuffle (the same for one player and one question, so a refresh doesn't reshuffle). */
export function shuffled<T>(list: T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const rand = () => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    return h / 4294967296;
  };
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  // A shuffle that came out in order is no puzzle.
  return list.length > 2 && out.every((x, i) => x === list[i]) ? out.reverse() : out;
}

/** What a player is shown: never the right answers. */
export interface PlayerQuestion {
  id: string;
  kind: QuestionKind;
  prompt: string;
  points: number;
  timeLimit: number | null;
  mediaKind: MediaKind;
  mediaPath: string | null;
  options?: string[];
  /** More than one right answer: several can be ticked. */
  multi?: boolean;
  items?: string[];
  unit?: string | null;
}

export function forPlayer(q: StoredQuestion, seed: string): PlayerQuestion {
  const base = { id: q.id, kind: q.config.kind, prompt: q.prompt, points: q.points, timeLimit: q.timeLimit, mediaKind: q.mediaKind, mediaPath: q.mediaPath };
  switch (q.config.kind) {
    case "qcm":
      return { ...base, options: q.config.options.map((o) => o.text), multi: q.config.options.filter((o) => o.correct).length > 1 };
    case "order":
      return { ...base, items: shuffled(q.config.items, `${seed}|${q.id}`) };
    case "estimate":
      return { ...base, unit: q.config.unit };
    default:
      return base;
  }
}
