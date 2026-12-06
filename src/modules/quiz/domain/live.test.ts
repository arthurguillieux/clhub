import { describe, expect, it } from "vitest";
import { everyoneAnswered, GRACE_MS, initialLive, joinLive, openQuestion, ranked, revealLive, submitLive, toLiveView, type LiveState } from "./live";
import { parseDraft, type StoredQuestion } from "./questions";

const q = (raw: Record<string, unknown>, id: string): StoredQuestion => {
  const r = parseDraft(raw);
  if (!r.ok) throw new Error(r.message);
  return { ...r.draft, id, mediaKind: "none", mediaPath: null };
};
const questions = [q({ prompt: "Capitale ?", kind: "text", answers: "Paris", timeLimit: 10 }, "q1"), q({ prompt: "Vrai ?", kind: "truefalse", answer: "true", points: 50 }, "q2")];

function lobby(names: string[]) {
  let state: LiveState = initialLive();
  names.forEach((name, i) => {
    const r = joinLive(state, { name, avatarId: null, token: null, freshId: `p${i}`, freshToken: `t${i}` });
    if (!r.ok) throw new Error(r.error);
    state = r.state;
  });
  return state;
}

describe("live quiz", () => {
  it("lets players join with a free animal, and refuses a taken name or a late arrival", () => {
    const s = lobby(["Léa", "Sam"]);
    expect(s.players.map((p) => p.avatarId)).toEqual(["renard", "grenouille"]);
    expect(joinLive(s, { name: "léa", avatarId: null, token: null, freshId: "x", freshToken: "y" })).toMatchObject({ ok: false });
    const started = openQuestion(s, questions, 0, 1000);
    expect(joinLive(started, { name: "Zoé", avatarId: null, token: null, freshId: "x", freshToken: "y" })).toMatchObject({ ok: false, error: "La partie a déjà commencé" });
    // someone already in can still rename
    expect(joinLive(started, { name: "Léa B", avatarId: null, token: "t0", freshId: "x", freshToken: "y" })).toMatchObject({ ok: true });
  });

  it("opens with the question's own clock (or 20 s), keeps the first answer, refuses a late one", () => {
    let s = openQuestion(lobby(["Léa", "Sam"]), questions, 0, 1000);
    expect(s.deadline).toBe(11000);
    s = (submitLive(s, "t0", "paris", 3000) as { ok: true; state: LiveState }).state;
    s = (submitLive(s, "t0", "lyon", 4000) as { ok: true; state: LiveState }).state;
    expect(s.answers.p0).toEqual({ answer: "paris", ms: 2000 });
    expect(submitLive(s, "t1", "paris", 11000 + GRACE_MS + 1)).toMatchObject({ ok: false });
    expect(everyoneAnswered(s)).toBe(false);
    s = (submitLive(s, "t1", "Londres", 5000) as { ok: true; state: LiveState }).state;
    expect(everyoneAnswered(s)).toBe(true);
  });

  it("marks at the reveal, adds points, and ranks by score then speed", () => {
    let s = openQuestion(lobby(["Léa", "Sam", "Zoé"]), questions, 0, 0);
    s = (submitLive(s, "t0", "paris", 4000) as { ok: true; state: LiveState }).state;
    s = (submitLive(s, "t1", "Paris", 2000) as { ok: true; state: LiveState }).state; // faster, same score
    // Zoé says nothing
    s = revealLive(s, questions);
    expect(s.phase).toBe("reveal");
    expect(s.gains).toEqual({ p0: { points: 100, correct: true }, p1: { points: 100, correct: true }, p2: { points: 0, correct: false } });
    expect(ranked(s.players).map((p) => p.name)).toEqual(["Sam", "Léa", "Zoé"]);
    // the right answer is only in the view once revealed
    const meta = { code: "ABC", version: 1, ended: false, title: "T", now: 0 };
    expect(toLiveView(openQuestion(lobby(["Léa"]), questions, 0, 0), questions, meta, null, () => true).expected).toBeNull();
    expect(toLiveView(s, questions, meta, "t0", () => true)).toMatchObject({ expected: "Paris", me: { id: "p0", rank: 2 } });
  });

  it("ends after the last question", () => {
    expect(openQuestion(lobby(["Léa"]), questions, 2, 0).phase).toBe("final");
  });
});
