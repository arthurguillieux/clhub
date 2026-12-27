import { expect, it } from "vitest";
import { isListening, listens, speak, voices, VOICE_MAX } from "./voices";

const t = 1_000_000;

it("says one line at a time over a villager's head, and only for a while", () => {
  speak("nour", "  Qui joue\n ce soir ? ", null, t);
  speak("sam", "x".repeat(300), null, t);
  expect(voices("lea", t).nour).toEqual({ text: "Qui joue ce soir ?" });
  expect(voices("lea", t).sam!.text).toHaveLength(VOICE_MAX);
  speak("nour", "J'arrive !", null, t + 1000);
  expect(voices("lea", t + 1000).nour!.text).toBe("J'arrive !");
  speak("sam", "   ", null, t + 1000);
  expect(voices("lea", t + 1000)).toEqual({ nour: { text: "J'arrive !" } });
  expect(voices("lea", t + 1000 + 5 * 60_000)).toEqual({});
});

it("keeps what is said to one member between the two of them", () => {
  speak("nour", "Bonjour tout le monde", null, t);
  speak("nour", "Une surprise pour toi", "lea", t + 1);
  expect(voices("lea", t + 2).nour).toEqual({ text: "Une surprise pour toi", to: "lea", at: t + 1 });
  expect(voices("nour", t + 2).nour!.to).toBe("lea");
  // The others still see the last line meant for all, and learn nothing of the other one.
  expect(voices("sam", t + 2)).toEqual({ nour: { text: "Bonjour tout le monde" } });
  expect(voices(null, t + 2)).toEqual({ nour: { text: "Bonjour tout le monde" } });
  speak("nour", "Et pour toi aussi", "sam", t + 3);
  expect(voices("lea", t + 4).nour!.text).toBe("Une surprise pour toi");
  expect(voices("sam", t + 4).nour!.text).toBe("Et pour toi aussi");
  speak("nour", "", null, t + 5);
  for (const who of ["lea", "sam", "nour"]) expect(voices(who, t + 6)).toEqual({});
});

it("knows whose page is on the village", () => {
  expect(isListening("lea", t)).toBe(false);
  listens("lea", t);
  expect(isListening("lea", t + 5000)).toBe(true);
  expect(isListening("lea", t + 60_000)).toBe(false);
});
