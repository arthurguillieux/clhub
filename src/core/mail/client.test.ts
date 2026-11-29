import { describe, expect, it } from "vitest";
import { withSenderName } from "./client";

describe("the sender of the club's mails", () => {
  it("is named « LE CLHUB », whatever the bare address", () => {
    expect(withSenderName("clhub@puzzpok.fr")).toBe("LE CLHUB <clhub@puzzpok.fr>");
    expect(withSenderName(" club@puzzpok.fr ")).toBe("LE CLHUB <club@puzzpok.fr>");
  });
  it("keeps an address that already names its sender", () => {
    expect(withSenderName("Le club <club@puzzpok.fr>")).toBe("Le club <club@puzzpok.fr>");
  });
});
