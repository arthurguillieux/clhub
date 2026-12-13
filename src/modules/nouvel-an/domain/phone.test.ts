import { describe, expect, it } from "vitest";
import { whatsappLink, whatsappNumber } from "./phone";

describe("whatsappNumber", () => {
  it("reads the numbers as people write them", () => {
    expect(whatsappNumber("06 12 34 56 78")).toBe("33612345678");
    expect(whatsappNumber("06.12.34.56.78")).toBe("33612345678");
    expect(whatsappNumber("+33 (0)6 12 34 56 78")).toBe("33612345678");
    expect(whatsappNumber("0033 6 12 34 56 78")).toBe("33612345678");
    expect(whatsappNumber("+32 470 12 34 56")).toBe("32470123456");
    expect(whatsappNumber("612345678")).toBe("33612345678");
  });
  it("refuses what isn't a number", () => {
    for (const raw of ["", "Camille", "12", "06 12", "camille@adresse.fr"]) expect(whatsappNumber(raw)).toBeNull();
  });
  it("leaves the choice of the person to WhatsApp without a number", () => {
    expect(whatsappLink(null, "Salut & à bientôt")).toBe("https://wa.me/?text=Salut%20%26%20%C3%A0%20bient%C3%B4t");
    expect(whatsappLink("0612345678", "a")).toBe("https://wa.me/33612345678?text=a");
  });
});
