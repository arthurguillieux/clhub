import { describe, expect, it } from "vitest";
import { placeOf } from "@/core/presence/places";
import { AT_HOME, cornerOf } from "./whereabouts";

const at = (path: string) => cornerOf(placeOf(path));

describe("where someone stands in the village", () => {
  it("is the corner of the Agora that goes with what they do", () => {
    expect(at("/jeux/salon/solitaire")).toBe("the");
    expect(at("/jeux/arcade/pigeon")).toBe("bar");
    expect(at("/jeux/duel/123")).toBe("bar");
    expect(at("/bibliotheque")).toBe("the");
    expect(at("/recettes/tarte")).toBe("the");
    expect(at("/pretotheque")).toBe("atelier");
  });
  it("is at home for those who are in their house, decorating it or not", () => {
    expect(at("/village/deco")).toBe(AT_HOME);
    expect(at("/village/maison")).toBe(AT_HOME);
    expect(at("/village/agora")).toBe("fete");
  });
  it("is the streets otherwise, and tells nothing of what is kept quiet", () => {
    for (const path of ["/", "/village", "/membres", "/celebrer/anniversaires/42", "/scenario/x", "/admin"]) expect(at(path)).toBeNull();
    expect(cornerOf(undefined)).toBeNull();
  });
});
