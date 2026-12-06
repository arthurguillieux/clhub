import { describe, expect, it } from "vitest";
import { forPlayer, mark, normalize, parseDraft, shuffled, textMatches, type QuestionConfig, type StoredQuestion } from "./questions";

const q = (config: QuestionConfig, points = 100) => ({ points, config });

describe("quiz questions", () => {
  it("checks what an author wrote", () => {
    expect(parseDraft({ prompt: "", kind: "qcm" })).toMatchObject({ ok: false });
    expect(parseDraft({ prompt: "Capitale ?", kind: "qcm", options: ["Paris", "Lyon"], correct: [] })).toMatchObject({ ok: false, message: expect.stringContaining("bonne réponse") });
    expect(parseDraft({ prompt: "Capitale ?", kind: "qcm", options: ["Paris", "paris"], correct: [0] })).toMatchObject({ ok: false, message: expect.stringContaining("identiques") });
    expect(parseDraft({ prompt: "Capitale ?", kind: "qcm", options: ["Paris", "Lyon", ""], correct: [0] })).toMatchObject({ ok: true, draft: { config: { options: [{ text: "Paris", correct: true }, { text: "Lyon", correct: false }] } } });
    expect(parseDraft({ prompt: "Taille", kind: "estimate", answer: "8 849,5", tolerance: "" })).toMatchObject({ ok: true, draft: { config: { answer: 8849.5, tolerance: 0.05 } } });
    expect(parseDraft({ prompt: "Dates", kind: "order", items: "a\nb" })).toMatchObject({ ok: false });
    expect(parseDraft({ prompt: "x", kind: "text", answers: "Paris\nParis\n  \nLutèce" })).toMatchObject({ ok: true, draft: { config: { answers: ["Paris", "Lutèce"] } } });
    expect(parseDraft({ prompt: "x", kind: "truefalse", answer: "false", points: "0", timeLimit: "2" })).toMatchObject({ ok: true, draft: { points: 100, timeLimit: null, config: { answer: false } } });
  });

  it("marks a choice, one answer or several", () => {
    const one = q({ kind: "qcm", options: [{ text: "A", correct: false }, { text: "B", correct: true }] });
    expect(mark(one, [1])).toMatchObject({ points: 100, correct: true, expected: "B" });
    expect(mark(one, [0])).toMatchObject({ points: 0, correct: false });
    expect(mark(one, "oups")).toMatchObject({ points: 0 });
    const many = q({ kind: "qcm", options: [{ text: "A", correct: true }, { text: "B", correct: true }, { text: "C", correct: false }, { text: "D", correct: false }] });
    expect(mark(many, [0, 1]).points).toBe(100);
    expect(mark(many, [0]).points).toBe(50);
    expect(mark(many, [0, 2]).points).toBe(0);
    expect(mark(many, [0, 1, 2]).correct).toBe(false);
  });

  it("marks true or false", () => {
    expect(mark(q({ kind: "truefalse", answer: true }), true).correct).toBe(true);
    expect(mark(q({ kind: "truefalse", answer: true }), false)).toMatchObject({ points: 0, expected: "Vrai" });
  });

  it("marks an estimate by how close it is", () => {
    const e = q({ kind: "estimate", answer: 1000, unit: "m", tolerance: 0.05 });
    expect(mark(e, 1040)).toMatchObject({ points: 100, correct: true, expected: "1000 m" });
    expect(mark(e, "1 040".replace(" ", "")).correct).toBe(true);
    expect(mark(e, 1275).points).toBe(50); // half-way from 5 % to 50 %
    expect(mark(e, 2000).points).toBe(0);
    expect(mark(e, "beaucoup").points).toBe(0);
    expect(mark(q({ kind: "estimate", answer: 0, unit: null, tolerance: 0.05 }), 0).correct).toBe(true);
  });

  it("forgives accents, case, articles, spaces and a typo — not another answer", () => {
    expect(normalize("L'Étoile  du Nord !")).toBe("etoile du nord");
    expect(textMatches("dicaprio", ["Leonardo Di Caprio", "Di Caprio"])).toBe(true);
    expect(textMatches("Leonardo di caprio", ["DiCaprio", "Leonardo DiCaprio"])).toBe(true);
    expect(textMatches("Mona Lisa", ["La Joconde", "Mona Lisa"])).toBe(true);
    expect(textMatches("Joconde", ["La Joconde"])).toBe(true);
    expect(textMatches("Jokonde", ["La Joconde"])).toBe(true); // one typo on a longer word
    expect(textMatches("Lyon", ["Lille"])).toBe(false);
    expect(textMatches("chat", ["chap"])).toBe(false); // short word: no typo allowed
    expect(textMatches("", ["x"])).toBe(false);
  });

  it("marks an order: all of it, or half of what is in place", () => {
    const o = q({ kind: "order", items: ["Un", "Deux", "Trois", "Quatre"] });
    expect(mark(o, ["Un", "Deux", "Trois", "Quatre"])).toMatchObject({ points: 100, correct: true, expected: "Un → Deux → Trois → Quatre" });
    expect(mark(o, ["un", "deux", "quatre", "trois"]).points).toBe(25);
    expect(mark(o, ["Un", "Un", "Un", "Un"]).points).toBe(0);
    expect(mark(o, "nope").points).toBe(0);
  });

  it("shows a player the question without its answers, the same every time", () => {
    const stored: StoredQuestion = { id: "q1", prompt: "Ordre ?", points: 10, timeLimit: 20, mediaKind: "image", mediaPath: "/uploads/quiz/x.jpg", config: { kind: "order", items: ["a", "b", "c", "d"] } };
    const seen = forPlayer(stored, "play-1");
    expect(seen).toMatchObject({ kind: "order", mediaKind: "image" });
    expect([...seen.items!].sort()).toEqual(["a", "b", "c", "d"]);
    expect(forPlayer(stored, "play-1")).toEqual(seen);
    expect(seen.items).not.toEqual(["a", "b", "c", "d"]);
    const choice = forPlayer({ ...stored, config: { kind: "qcm", options: [{ text: "x", correct: true }, { text: "y", correct: true }, { text: "z", correct: false }] } }, "s");
    expect(JSON.stringify(choice)).not.toContain("correct");
    expect(choice.multi).toBe(true);
    expect(shuffled([1, 2, 3, 4, 5, 6], "a")).toEqual(shuffled([1, 2, 3, 4, 5, 6], "a"));
  });
});
