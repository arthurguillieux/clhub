import { beforeEach, describe, expect, it } from "vitest";
import { listen } from "@/core/presence/ears";
import { BOARDING_MS, PLACES, tripMs } from "../domain/train";
import { getOff, getOn, LOUD_EVERY_MS, trainFor } from "./train";

const who = (id: string, shown = true) => ({ id, name: id.toUpperCase(), shown });
const T0 = 1_000_000_000;

describe("the little train of the whole club", () => {
  beforeEach(() => {
    delete (globalThis as { __clhubTrain?: unknown }).__clhubTrain;
  });
  it("starts its countdown with the first who gets on, and tells every page", () => {
    const heard: unknown[] = [];
    const stop = listen("sam", (event, data) => heard.push([event, data]), true);
    const stopOut = listen("out", () => heard.push("never"), false);
    expect(trainFor("sam", T0)).toBeNull();
    expect(getOn(who("lea"), "frissons", T0)).toBe("aboard");
    expect(heard).toEqual([["train", expect.objectContaining({ left: BOARDING_MS, seats: { lea: 0 }, taken: 1, by: "LEA", loud: true })]]);
    // A second one doesn't make everyone wait longer.
    getOn(who("sam"), "frissons", T0 + 5000);
    expect(trainFor("lea", T0 + 5000)).toMatchObject({ left: BOARDING_MS - 5000, seats: { lea: 0, sam: 1 } });
    stop();
    stopOut();
  });
  it("has twelve seats, and is caught neither full nor gone", () => {
    for (let i = 0; i < PLACES; i++) expect(getOn(who("m" + i), "frissons", T0)).toBe("aboard");
    expect(getOn(who("m3"), "frissons", T0)).toBe("aboard");
    expect(getOn(who("late"), "frissons", T0)).toBe("full");
    getOff("m4", T0 + 100);
    expect(getOn(who("late"), "frissons", T0 + 200)).toBe("aboard");
    expect(trainFor("late", T0 + 200)!.seats.late).toBe(4);
    getOff("late", T0 + BOARDING_MS + 1);
    expect(getOn(who("late"), "frissons", T0 + BOARDING_MS + 2)).toBe("away");
    expect(trainFor("late", T0 + BOARDING_MS + tripMs("frissons"))).toBeNull();
    expect(getOn(who("late"), "frissons", T0 + BOARDING_MS + tripMs("frissons"))).toBe("aboard");
  });
  it("stays at the platform when everyone has got off before it leaves", () => {
    getOn(who("lea"), "frissons", T0);
    getOff("lea", T0 + 1000);
    expect(trainFor("lea", T0 + 1000)).toBeNull();
  });
  it("keeps quiet about those who chose not to be shown", () => {
    getOn(who("lea", false), "frissons", T0);
    getOn(who("sam"), "frissons", T0);
    expect(trainFor("sam", T0)).toMatchObject({ seats: { sam: 1 }, taken: 2, by: null });
    expect(trainFor("lea", T0)!.seats).toEqual({ lea: 0, sam: 1 });
  });
  it("isn't announced on every page of the club more than now and then", () => {
    const next = T0 + BOARDING_MS + tripMs("frissons");
    getOn(who("lea"), "frissons", T0);
    getOn(who("lea"), "frissons", next);
    expect(trainFor("sam", next)!.loud).toBe(false);
    getOff("lea", next);
    getOn(who("lea"), "frissons", T0 + LOUD_EVERY_MS);
    expect(trainFor("sam", T0 + LOUD_EVERY_MS)!.loud).toBe(true);
  });
});
