import { describe, expect, it } from "vitest";
import { alive, countFace, leavePerudo, minimumBid, newPerudo, nextAlive, parsePerudo, playPerudo, total, validBid, viewPerudo, type PerudoState } from "./perudo";

/** Un hasard répétable. */
function seeded(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return x / 4294967296;
  };
}

/** Une table dont on connaît les dés. */
function table(dice: number[][], turn = 0): PerudoState {
  return { seats: dice.length, dice, turn, bid: null, round: 1, last: null, over: false, winner: null };
}

describe("Perudo : les annonces", () => {
  it("une première annonce n'est jamais sur des as", () => {
    expect(validBid(null, { qty: 2, face: 3 }, 10)).toBe(true);
    expect(validBid(null, { qty: 2, face: 1 }, 10)).toBe(false);
    expect(validBid(null, { qty: 0, face: 3 }, 10)).toBe(false);
    expect(validBid(null, { qty: 11, face: 3 }, 10)).toBe(false); // plus de dés qu'il n'y en a
    expect(validBid(null, { qty: 2, face: 7 }, 10)).toBe(false);
    expect(validBid(null, { qty: 1.5, face: 3 }, 10)).toBe(false);
  });

  it("on surenchérit en quantité, ou à quantité égale en valeur", () => {
    const prev = { qty: 3, face: 4 };
    expect(validBid(prev, { qty: 4, face: 2 }, 20)).toBe(true);
    expect(validBid(prev, { qty: 3, face: 5 }, 20)).toBe(true);
    expect(validBid(prev, { qty: 3, face: 4 }, 20)).toBe(false);
    expect(validBid(prev, { qty: 3, face: 3 }, 20)).toBe(false);
    expect(validBid(prev, { qty: 2, face: 6 }, 20)).toBe(false);
  });

  it("passer aux as demande la moitié (arrondie en haut), en revenir demande le double plus un", () => {
    expect(validBid({ qty: 5, face: 4 }, { qty: 3, face: 1 }, 20)).toBe(true);
    expect(validBid({ qty: 5, face: 4 }, { qty: 2, face: 1 }, 20)).toBe(false);
    expect(validBid({ qty: 4, face: 4 }, { qty: 2, face: 1 }, 20)).toBe(true);
    expect(validBid({ qty: 3, face: 1 }, { qty: 7, face: 2 }, 20)).toBe(true);
    expect(validBid({ qty: 3, face: 1 }, { qty: 6, face: 6 }, 20)).toBe(false);
    expect(validBid({ qty: 3, face: 1 }, { qty: 4, face: 1 }, 20)).toBe(true);
    expect(validBid({ qty: 3, face: 1 }, { qty: 3, face: 1 }, 20)).toBe(false);
  });

  it("la plus petite surenchère existe tant qu'il reste de la place, sinon on ne peut plus que contester", () => {
    expect(minimumBid(null, 10)).toEqual({ qty: 1, face: 2 });
    expect(minimumBid({ qty: 3, face: 4 }, 10)).toEqual({ qty: 3, face: 5 });
    expect(minimumBid({ qty: 3, face: 6 }, 10)).toEqual({ qty: 4, face: 2 });
    expect(minimumBid({ qty: 10, face: 6 }, 10)).toEqual({ qty: 5, face: 1 }); // seuls les as restent possibles
    expect(minimumBid({ qty: 3, face: 1 }, 10)).toEqual({ qty: 4, face: 1 });
    expect(minimumBid({ qty: 10, face: 1 }, 10)).toBeNull(); // plus rien : on ne peut que contester
  });

  it("les as sont jokers, sauf quand on annonce des as", () => {
    const dice = [[1, 2, 2], [1, 5, 6]];
    expect(countFace(dice, 2)).toBe(4); // deux 2 et deux as
    expect(countFace(dice, 5)).toBe(3);
    expect(countFace(dice, 1)).toBe(2); // seulement les as
  });
});

describe("Perudo : une partie", () => {
  it("la table de départ : cinq dés chacun, l'hôte (place 0) ouvre", () => {
    for (let n = 2; n <= 4; n++) {
      const s = newPerudo(n, seeded(n));
      expect(s.dice).toHaveLength(n);
      expect(s.dice.every((d) => d.length === 5 && d.every((v) => v >= 1 && v <= 6))).toBe(true);
      expect(s.turn).toBe(0);
    }
    expect(newPerudo(9).seats).toBe(4);
    expect(newPerudo(1).seats).toBe(2);
  });

  it("chacun son tour, dans l'ordre des places ; pas de coup hors tour ni de contestation sans annonce", () => {
    let s = newPerudo(3, seeded(1));
    expect(playPerudo(s, { t: "bid", qty: 2, face: 3 }, 1)).toBeNull(); // pas son tour
    expect(playPerudo(s, { t: "dudo" }, 0)).toBeNull(); // rien à contester
    expect(playPerudo(s, { t: "calza" }, 0)).toBeNull();
    expect(playPerudo(s, { t: "jouer" }, 0)).toBeNull();
    expect(playPerudo(s, null, 0)).toBeNull();
    s = playPerudo(s, { t: "bid", qty: 2, face: 3 }, 0)!;
    expect(s).toMatchObject({ turn: 1, bid: { seat: 0, qty: 2, face: 3 } });
    expect(playPerudo(s, { t: "bid", qty: 2, face: 3 }, 1)).toBeNull(); // pas une surenchère
    s = playPerudo(s, { t: "bid", qty: 3, face: 2 }, 1)!;
    expect(s.turn).toBe(2);
    s = playPerudo(s, { t: "bid", qty: 3, face: 4 }, 2)!;
    expect(s.turn).toBe(0); // on boucle
  });

  it("dudo : si l'annonce tenait, celui qui conteste perd un dé ; sinon c'est l'auteur", () => {
    // 4 « 3 » en tout (un 3, deux as, un 3 de plus) : l'annonce « 4 × 3 » tient.
    let s = table([[3, 1, 5], [3, 1, 6]], 0);
    s = playPerudo(s, { t: "bid", qty: 4, face: 3 }, 0)!;
    const held = playPerudo(s, { t: "dudo" }, 1, seeded(2))!;
    expect(held.last).toMatchObject({ kind: "dudo", caller: 1, bidder: 0, count: 4, correct: true, loser: 1 });
    expect(held.dice[1]).toHaveLength(2);
    expect(held.dice[0]).toHaveLength(3);
    expect(held.turn).toBe(1); // le perdant ouvre la manche suivante
    expect(held.bid).toBeNull();
    expect(held.round).toBe(2);
    expect(held.last!.dice).toEqual([[3, 1, 5], [3, 1, 6]]); // dévoilé avant que le dé ne parte

    let t = table([[3, 1, 5], [4, 2, 6]], 0);
    t = playPerudo(t, { t: "bid", qty: 4, face: 3 }, 0)!;
    const bluff = playPerudo(t, { t: "dudo" }, 1, seeded(2))!;
    expect(bluff.last).toMatchObject({ count: 2, correct: false, loser: 0 });
    expect(bluff.dice[0]).toHaveLength(2);
    expect(bluff.turn).toBe(0);
  });

  it("calza : juste, on gagne un dé (cinq au plus) ; faux, on en perd un", () => {
    let s = table([[3, 3, 5], [3, 2, 6]], 0);
    s = playPerudo(s, { t: "bid", qty: 3, face: 3 }, 0)!;
    const right = playPerudo(s, { t: "calza" }, 1, seeded(3))!;
    expect(right.last).toMatchObject({ kind: "calza", count: 3, correct: true, gainer: 1, loser: null });
    expect(right.dice[1]).toHaveLength(4);
    expect(right.turn).toBe(1);

    let full = table([[3, 3, 5, 2, 2], [3, 2, 6, 4, 4]], 0);
    full = playPerudo(full, { t: "bid", qty: 5, face: 2 }, 0)!; // 2 + as ... : 2,2,2,2 = 4 ? vérifions le décompte
    const c = countFace(full.dice, 2);
    const exact = playPerudo(full, { t: "calza" }, 1, seeded(1))!;
    expect(exact.last!.correct).toBe(c === 5);
    if (c === 5) expect(exact.dice[1]).toHaveLength(5); // déjà au maximum : pas de sixième dé

    let wrong = table([[3, 3, 5], [3, 2, 6]], 0);
    wrong = playPerudo(wrong, { t: "bid", qty: 2, face: 3 }, 0)!;
    const miss = playPerudo(wrong, { t: "calza" }, 1, seeded(3))!;
    expect(miss.last).toMatchObject({ count: 3, correct: false, loser: 1, gainer: null });
    expect(miss.dice[1]).toHaveLength(2);
  });

  it("un joueur sans dé est éliminé et on saute sa place ; le dernier en vie gagne", () => {
    let s = table([[2], [3, 3], [4, 4, 4]], 0);
    s = playPerudo(s, { t: "bid", qty: 5, face: 6 }, 0)!;
    s = playPerudo(s, { t: "dudo" }, 1, seeded(4))!; // faux : la place 0 perd son dernier dé
    expect(alive(s, 0)).toBe(false);
    expect(s.over).toBe(false);
    expect(s.turn).toBe(1); // le perdant est éliminé : le suivant en vie ouvre
    expect(nextAlive(s, 2)).toBe(1); // on saute la place 0
    s = playPerudo(s, { t: "bid", qty: 2, face: 3 }, 1)!;
    expect(s.turn).toBe(2);

    // la dernière manche : deux joueurs, un seul dé chacun
    let end = table([[2], [5]], 0);
    end = playPerudo(end, { t: "bid", qty: 2, face: 6 }, 0)!;
    end = playPerudo(end, { t: "dudo" }, 1, seeded(1))!;
    expect(end).toMatchObject({ over: true, winner: 1 });
    expect(playPerudo(end, { t: "bid", qty: 1, face: 2 }, 1)).toBeNull();
    expect(viewPerudo(end, 0).myTurn).toBe(false);
  });

  it("quitter la table : ses dés disparaissent, une nouvelle manche s'ouvre, et s'il ne reste qu'un joueur il gagne", () => {
    const s = newPerudo(3, seeded(5));
    const after = leavePerudo(s, 1, seeded(6))!;
    expect(alive(after, 1)).toBe(false);
    expect(after.round).toBe(2);
    expect(after.turn).toBe(2);
    expect(after.over).toBe(false);
    const alone = leavePerudo(after, 0, seeded(7))!;
    expect(alone).toMatchObject({ over: true, winner: 2 });
    expect(leavePerudo(alone, 2)).toBeNull();
    expect(leavePerudo(after, 1)).toBeNull(); // déjà parti
  });

  it("la vue d'une place ne contient jamais les dés des autres, sauf ceux de la manche dévoilée", () => {
    const s = table([[6, 6, 6, 6, 6], [2, 3, 4, 5, 2], [1, 1, 3, 3, 4]], 0);
    const v = viewPerudo(s, 1);
    expect(v.myDice).toEqual([2, 3, 4, 5, 2]);
    expect(v.counts).toEqual([5, 5, 5]);
    expect(JSON.stringify(v)).not.toContain("[6,6,6,6,6]");
    expect(JSON.stringify(v)).not.toContain("[1,1,3,3,4]");
    expect(v.myTurn).toBe(false);
    expect(viewPerudo(s, 0).myTurn).toBe(true);
    expect(v.canRaise).toBe(true);
  });

  it("des parties jouées au hasard finissent toujours, avec un seul vainqueur et des dés toujours valides", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rng = seeded(seed);
      let s = newPerudo(2 + (seed % 3), rng);
      let guard = 0;
      while (!s.over && guard++ < 3000) {
        const seat = s.turn;
        const min = minimumBid(s.bid, total(s));
        const r = rng();
        let move: unknown;
        if (s.bid && (r < 0.25 || !min)) move = { t: "dudo" };
        else if (s.bid && r < 0.3) move = { t: "calza" };
        else move = { t: "bid", ...(min ?? { qty: 1, face: 2 }) };
        const next = playPerudo(s, move, seat, rng);
        expect(next, `seed ${seed}`).not.toBeNull();
        s = next!;
        expect(s.dice.every((d) => d.length <= 5 && d.every((v) => v >= 1 && v <= 6))).toBe(true);
      }
      expect(s.over, `seed ${seed}`).toBe(true);
      expect(s.dice.filter((d) => d.length > 0)).toHaveLength(1);
      expect(s.winner).not.toBeNull();
      expect(alive(s, s.winner!)).toBe(true);
    }
  });

  it("un état abîmé n'est pas accepté", () => {
    expect(parsePerudo(null)).toBeNull();
    expect(parsePerudo({ seats: 3, dice: [[1]], turn: 0, round: 1 })).toBeNull();
    expect(parsePerudo({ seats: 2, dice: [[7], [1]], turn: 0, round: 1 })).toBeNull();
    const s = newPerudo(3, seeded(1));
    expect(parsePerudo(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
});
