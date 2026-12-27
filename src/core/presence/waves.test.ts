import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AGAIN_MS, LATE_MS, leaveWave, mayWave, noteWave, takeWaves } from "./waves";

const lea = { id: "w-lea", name: "Léa", image: null };

describe("a wave", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("is handed over once, and then isn't late", () => {
    const late = vi.fn();
    leaveWave(lea, "w-tom", false, late);
    expect(takeWaves("w-lea")).toEqual([]);
    expect(takeWaves("w-tom")).toMatchObject([{ from: "w-lea", name: "Léa", reply: false }]);
    expect(takeWaves("w-tom")).toEqual([]);
    vi.advanceTimersByTime(LATE_MS * 2);
    expect(late).not.toHaveBeenCalled();
  });
  it("is told otherwise when nobody came for it", () => {
    const late = vi.fn();
    leaveWave(lea, "w-tom", false, late);
    vi.advanceTimersByTime(LATE_MS + 1);
    expect(late).toHaveBeenCalledOnce();
    expect(takeWaves("w-tom")).toEqual([]);
  });
  it("carries a picture of the villager, and only a picture", () => {
    const png = "data:image/png;base64,iVBORw0KGgo=";
    leaveWave(lea, "w-tom", false, () => {}, "https://ailleurs.example/x.png");
    leaveWave(lea, "w-tom", false, () => {}, png);
    leaveWave(lea, "w-tom", true, () => {});
    expect(takeWaves("w-tom").map((w) => w.portrait)).toEqual([null, png, png]);
  });
  it("can say something", () => {
    leaveWave(lea, "w-tom", true, () => {}, null, "Tu viens jouer ?");
    expect(takeWaves("w-tom")[0]!.text).toBe("Tu viens jouer ?");
  });
  it("leaves some time before the next, but can be answered at once, one time", () => {
    expect(mayWave("w-tom", "w-lea", true, 0)).toBe(false);
    expect(mayWave("w-lea", "w-tom", false, 0)).toBe(true);
    noteWave("w-lea", "w-tom", false, 0);
    expect(mayWave("w-lea", "w-tom", false, 1000)).toBe(false);
    expect(mayWave("w-tom", "w-lea", true, 1000)).toBe(true);
    noteWave("w-tom", "w-lea", true, 1000);
    expect(mayWave("w-tom", "w-lea", true, 2000)).toBe(false);
    expect(mayWave("w-lea", "w-tom", false, AGAIN_MS)).toBe(true);
  });
});
