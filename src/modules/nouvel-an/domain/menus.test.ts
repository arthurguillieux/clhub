import { describe, expect, it } from "vitest";
import { dishAsRecipe, dishCost, shopping, type Ingredient } from "./menus";
import { readPeople } from "./people";
import { budget, dinersOf, eventDays, headcount, itemNeed, nightsOf, type BudgetGuest } from "./plan";

const DAYS = eventDays("2026-12-31", "2027-01-02");
const guest = (id: string, o: Partial<BudgetGuest> = {}): BudgetGuest => ({ id, answer: "yes", days: null, optionId: null, receivedCents: 0, ...o });
const balance = (b: ReturnType<typeof budget>, id: string) => b.accounts.find((a) => a.guestId === id)?.balanceCents;

describe("a list pasted from a spreadsheet", () => {
  it("reads columns with or without titles, in any order", () => {
    expect(readPeople("Prénom\tNom\tMail\tVient\nCamille\tMartin\tcamille@example.com\toui\nNoé\tPetit\t\tnon")).toEqual([
      { name: "Camille Martin", email: "camille@example.com" },
      { name: "Noé Petit", email: null },
    ]);
    expect(readPeople("camille@example.com\tCamille\nNoé")).toEqual([
      { name: "Camille", email: "camille@example.com" },
      { name: "Noé", email: null },
    ]);
  });

  it("takes other separators, skips blanks and doubles", () => {
    expect(readPeople("Camille;camille@example.com\n\nCAMILLE;Camille@example.com\nNoé;\nnoe;")).toEqual([
      { name: "Camille", email: "camille@example.com" },
      { name: "Noé", email: null },
    ]);
    expect(readPeople("\n \n")).toEqual([]);
  });
});

describe("the place by the nights", () => {
  it("counts the nights between two days in a row, one at least", () => {
    expect([null, DAYS.slice(0, 2), [DAYS[0]!], [DAYS[0]!, DAYS[2]!]].map((days) => nightsOf({ days }, DAYS))).toEqual([2, 1, 1, 1]);
  });

  const input = {
    days: DAYS,
    guests: [guest("a", { optionId: "o" }), guest("b", { optionId: "o", days: DAYS.slice(0, 2) })],
    options: [{ id: "o", priceCents: 8000 }],
    lines: [{ key: "cost:1", label: "Le lieu", estimateCents: 16000, split: "options" as const }],
    expenses: [],
  };
  it("is off unless asked for, then one night of two pays half", () => {
    expect([balance(budget(input), "a"), balance(budget(input), "b")]).toEqual([8000, 8000]);
    const b = budget({ ...input, placeByNights: true });
    expect([balance(b, "a"), balance(b, "b")]).toEqual([8000, 4000]);
    expect(b.options).toEqual({ collectedCents: 12000, costCents: 16000 });
  });

  it("without options, shares the whole price by the nights", () => {
    const b = budget({ ...input, options: [], placeByNights: true });
    expect([balance(b, "a"), balance(b, "b")]).toEqual([10667, 5333]);
  });
});

describe("the money someone will advance", () => {
  const input = { days: DAYS, guests: [guest("a"), guest("b")], options: [], lines: [{ key: "list:1", label: "Courses", estimateCents: 30000, split: "equal" as const }] };
  it("comes off what they pay now, the parts unchanged", () => {
    const b = budget({ ...input, expenses: [{ guestId: "a", cents: 10000, lineKey: "list:1", planned: true }] });
    expect([b.totalCents, balance(b, "a"), balance(b, "b")]).toEqual([30000, 5000, 15000]);
  });

  it("once spent, the estimate stands while there is more to buy, and gives way after", () => {
    const expenses = [{ guestId: "a", cents: 11000, lineKey: "list:1" }];
    const more = budget({ ...input, lines: [{ ...input.lines[0]!, moreToBuy: true }], expenses });
    expect([more.totalCents, balance(more, "a")]).toEqual([30000, 4000]);
    const all = budget({ ...input, expenses });
    expect([all.totalCents, balance(all, "a"), balance(all, "b")]).toEqual([11000, -5500, 5500]);
  });
});

describe("the menus", () => {
  const people = [guest("a"), guest("b"), guest("c", { days: [DAYS[1]!] }), guest("d", { answer: "maybe" })];
  const hc = headcount(people, DAYS, [], null);
  const ingredient = (name: string, dishId: string, ratio: number, o: Partial<Ingredient> = {}): Ingredient => {
    const i = { id: `${dishId}-${name}`, dishId, name, rule: "person" as const, ratio, unit: "g", packPriceCents: null, priceFor: "total" as const, guestId: null, bought: false, ...o };
    return { ...i, need: itemNeed({ ...i, perPack: 1, stock: 0, overridePacks: null, diners: 2 }, hc) };
  };

  it("counts those who are there that day", () => {
    expect(DAYS.map((d) => dinersOf(people, DAYS, d, null))).toEqual([2, 3, 2]);
    expect(dinersOf(people, DAYS, DAYS[0]!, 18)).toBe(18);
  });

  it("prices a dish by its ingredients, or as a whole", () => {
    const items = [ingredient("Fromage", "d1", 0.2, { unit: "kg", packPriceCents: 1500, priceFor: "unit" }), ingredient("Salade", "d1", 1, { rule: "fixed", packPriceCents: 250 }), ingredient("Sel", "d1", 1)];
    expect(dishCost({ pricing: "ingredient", priceCents: 9999, pricePerPerson: false }, items, 2)).toBe(600 + 250);
    expect(dishCost({ pricing: "dish", priceCents: 3000, pricePerPerson: false }, items, 2)).toBe(3000);
    expect(dishCost({ pricing: "dish", priceCents: 700, pricePerPerson: true }, items, 2)).toBe(1400);
  });

  it("adds up the same thing from two dishes, not two units", () => {
    const lines = shopping([ingredient("Crème", "d1", 50), ingredient("creme", "d2", 25, { guestId: "a", bought: true }), ingredient("Crème", "d2", 1, { unit: "pot" })], (id) => (id === "d1" ? "Gratin" : "Tarte"));
    expect(lines).toHaveLength(2);
    expect(lines.find((l) => l.unit === "g")).toMatchObject({ units: 150, dishes: ["Gratin", "Tarte"], guestIds: ["a"], bought: false });
  });

  it("becomes a recipe", () => {
    expect(dishAsRecipe({ name: "Raclette", ingredients: [ingredient("Fromage", "d1", 200)] }, 2, "Nouvel an 2026")).toMatchObject({ title: "Raclette", servings: 2, ingredients: "400 g · Fromage" });
  });
});
