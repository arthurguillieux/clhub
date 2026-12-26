import { expect, it } from "vitest";
import { speak, voices, VOICE_MAX } from "./voices";

it("says one line at a time over a villager's head, and only for a while", () => {
  const t = 1_000_000;
  speak("nour", "  Qui joue\n ce soir ? ", t);
  speak("sam", "x".repeat(300), t);
  expect(voices(t).nour).toBe("Qui joue ce soir ?");
  expect(voices(t).sam).toHaveLength(VOICE_MAX);
  speak("nour", "J'arrive !", t + 1000);
  expect(voices(t + 1000).nour).toBe("J'arrive !");
  speak("sam", "   ", t + 1000);
  expect(voices(t + 1000)).toEqual({ nour: "J'arrive !" });
  expect(voices(t + 1000 + 5 * 60_000)).toEqual({});
});
