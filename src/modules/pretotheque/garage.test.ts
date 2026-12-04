import { describe, expect, it } from "vitest";
import { fold } from "@/modules/recos/domain/shelves";
import { GARAGE_THINGS, guessCategory } from "./garage";

describe("le tour du garage", () => {
  it("lists each thing once", () => {
    const names = GARAGE_THINGS.map((t) => fold(t.name));
    expect(new Set(names).size).toBe(names.length);
  });

  it("guesses a Prêtothèque shelf from a name", () => {
    expect(guessCategory("Ponceuse Bosch")).toBe("bricolage");
    expect(guessCategory("Kärcher K4")).toBe("jardinage");
    expect(guessCategory("Escabeau 5 marches")).toBe("bricolage");
    expect(guessCategory("Appareil à raclette 8 personnes")).toBe("festif");
    expect(guessCategory("Shampouineuse")).toBe("menage");
    expect(guessCategory("Aspirateur d'atelier (eau et poussière)")).toBe("bricolage");
    expect(guessCategory("Tente de réception")).toBe("festif");
    expect(guessCategory("Tente")).toBe("autre");
    expect(guessCategory("Un truc mystère")).toBeNull();
  });
});
