import { describe, expect, it } from "vitest";
import { NYE_FOOTER, NYE_KICKER } from "@/core/mail/templates/NyeEmail";
import { defaultInviteText, forGuest, invitation, ownLines, usualLine } from "./invite";

const party = { title: "Nouvel an 2027", place: "au gîte", message: "Duvets !", subject: "", text: "", lines: {} };
const camille = { name: "Camille Martin", dates: "le 31 décembre", organizer: "Sam" };

describe("the invitation's words", () => {
  it("says the organizers' word, when there is one", () => {
    expect(defaultInviteText({ message: " " })).toMatch(/^Dis-nous/);
    expect(defaultInviteText({ message: "Duvets !" })).toMatch(/^Duvets !\n\nDis-nous/);
  });
  it("puts each guest's first name and their own days", () => {
    expect(forGuest("Salut {prénom}, {Prenom} ! C'est {dates}.", "Camille Martin", "le 31 décembre")).toBe("Salut Camille, Camille ! C'est le 31 décembre.");
  });
  it("fills every line in", () => {
    const m = invitation(party, camille);
    expect(m).toMatchObject({ subject: "🥂 Nouvel an 2027 : tu es invité·e", heading: "Sam t'invite !", cta: "Je réponds 🎉" });
    expect(m.look).toMatchObject({ title: "Nouvel an 2027 🥂", when: "📅 le 31 décembre", where: "📍 au gîte" });
    expect(m.lines[0]).toBe("Duvets !");
  });
  it("takes the organizers' lines, leaves out those they removed and a place there isn't", () => {
    const m = invitation({ ...party, place: " ", lines: { heading: "{prénom}, {orga} compte sur toi", footer: "", text: "", cta: "" } }, camille);
    expect(m.heading).toBe("Camille, Sam compte sur toi");
    expect(m.look).toMatchObject({ footer: "", where: "" });
    expect(m.lines).toEqual([]);
    expect(m.cta).toBe("Je réponds 🎉"); // the mail is nothing without its button
  });
  it("keeps only what differs from the club's words", () => {
    expect(ownLines({ kicker: ` ${usualLine("kicker")} `, title: "La fête", when: "", cta: " ", text: "" })).toEqual({ title: "La fête", when: "", text: "" });
  });
  it("shares its first and last lines with the other mails", () => {
    expect([usualLine("kicker"), usualLine("footer")]).toEqual([NYE_KICKER, NYE_FOOTER]);
  });
});
