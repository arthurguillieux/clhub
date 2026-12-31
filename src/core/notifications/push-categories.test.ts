import { describe, expect, it } from "vitest";
import { PUSH_CATEGORIES, pushCategoryOf, wantsPush } from "./push-categories";

describe("phone notifications", () => {
  it("sorts each notification into the category a member can turn off", () => {
    expect(pushCategoryOf("meal.invited")).toBe("invitations");
    expect(pushCategoryOf("birthday.invited")).toBe("invitations");
    expect(pushCategoryOf("nye.invited")).toBe("invitations");
    expect(pushCategoryOf("lettre.entrusted")).toBe("invitations");
    expect(pushCategoryOf("booking.requested")).toBe("prets");
    expect(pushCategoryOf("don.interest")).toBe("prets");
    expect(pushCategoryOf("reco.comment")).toBe("recos");
    expect(pushCategoryOf("meal.reminder")).toBe("evenements");
    expect(pushCategoryOf("birthday.bought")).toBe("evenements");
    expect(pushCategoryOf("duel.invited")).toBe("duels");
    expect(pushCategoryOf("duel.turn")).toBe("duels");
    expect(pushCategoryOf("perudo.invited")).toBe("duels");
    expect(pushCategoryOf("perudo.turn")).toBe("duels");
    expect(pushCategoryOf("plouf.invited")).toBe("duels");
    expect(pushCategoryOf("achievement.unlocked")).toBeNull();
    expect(pushCategoryOf("bug.report")).toBeNull();
    expect(pushCategoryOf("village.note")).toBe("village");
    expect(pushCategoryOf("village.wave")).toBeNull();
    for (const kind of ["meal.invited", "booking.approved", "reco.voice", "nye.reminder"]) {
      expect(PUSH_CATEGORIES.map((c) => c.key)).toContain(pushCategoryOf(kind));
    }
  });

  it("is on unless turned off, and never mixes with the mail choices", () => {
    expect(wantsPush({}, "recos")).toBe(true);
    expect(wantsPush(null, "recos")).toBe(true);
    expect(wantsPush({ push_recos: false }, "recos")).toBe(false);
    expect(wantsPush({ recos: false }, "recos")).toBe(true);
    expect(wantsPush({ push_recos: true }, "recos")).toBe(true);
  });
});
