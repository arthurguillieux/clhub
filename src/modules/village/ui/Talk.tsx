"use client";

/** What someone of the village says to me, at the bottom of the screen, and what I can answer. */
export interface Words {
  name: string;
  text: string;
  choices: { t: string; n: string }[];
}

export function Talk({ words, onAnswer }: { words: Words; onAnswer: (choice: string) => void }) {
  return (
    <section className="vg-talk" aria-label={words.name}>
      <b>{words.name}</b>
      <p aria-live="polite">{words.text}</p>
      <div>
        {words.choices.map((c, i) => (
          <button key={words.text + c.t} type="button" autoFocus={i === 0} onClick={() => onAnswer(c.t)}>
            {c.n}
          </button>
        ))}
      </div>
    </section>
  );
}
