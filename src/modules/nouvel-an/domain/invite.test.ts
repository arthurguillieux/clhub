import { describe, expect, it } from "vitest";
import { defaultInviteText, forGuest } from "./invite";

describe("the invitation's words", () => {
  it("says the dates, the place and the organizers' word, skipping what is empty", () => {
    expect(defaultInviteText({ place: "", message: " " })).toBe("C'est {dates}.\n\nDis-nous si tu viens, quels jours, et ce que tu ne manges pas.");
    expect(defaultInviteText({ place: "au gîte", message: "Duvets !" })).toContain("au gîte.\n\nDuvets !");
  });
  it("puts each guest's first name and their own days", () => {
    expect(forGuest("Salut {prénom}, {Prenom} ! C'est {dates}.", "Camille Martin", "le 31 décembre")).toBe("Salut Camille, Camille ! C'est le 31 décembre.");
  });
});
