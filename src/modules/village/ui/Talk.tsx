"use client";

import { useState } from "react";

/** What someone of the village says to me, at the bottom of the screen, and what I can answer. */
export interface Words {
  name: string;
  text: string;
  choices: { t: string; n: string }[];
}

export function Talk({ words, onAnswer }: { words: Words; onAnswer: (choice: string) => void }) {
  // Answered once: a finger too quick doesn't answer the same words twice, and lose what it meant for the next ones.
  const [answered, setAnswered] = useState<Words | null>(null);
  return (
    <section className="vg-talk" aria-label={words.name}>
      <b>{words.name}</b>
      <p aria-live="polite">{words.text}</p>
      <div>
        {words.choices.map((c, i) => (
          <button
            key={words.text + c.t}
            type="button"
            autoFocus={i === 0}
            disabled={answered === words}
            onClick={() => {
              setAnswered(words);
              onAnswer(c.t);
            }}
          >
            {c.n}
          </button>
        ))}
      </div>
    </section>
  );
}
