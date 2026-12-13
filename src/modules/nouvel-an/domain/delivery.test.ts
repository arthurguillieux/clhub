import { describe, expect, it } from "vitest";
import { deliveryOf } from "./delivery";

const sent = { invited: true, invitedBy: "mail", mailError: null, event: null };

describe("what became of an invitation", () => {
  it("never says a mail arrived without knowing it", () => {
    expect(deliveryOf(sent)?.state).toBe("left");
    expect(deliveryOf({ ...sent, event: "sent" })?.state).toBe("left");
    expect(deliveryOf({ ...sent, event: "delivered" })?.state).toBe("arrived");
  });
  it("tells a failure first, with why", () => {
    expect(deliveryOf({ ...sent, mailError: "la limite" })).toMatchObject({ state: "failed", detail: "la limite" });
    expect(deliveryOf({ ...sent, event: "bounced" })?.state).toBe("failed");
  });
  it("knows a page that was opened, however the link got there", () => {
    expect(deliveryOf({ ...sent, opened: "13 déc." })).toMatchObject({ state: "arrived", detail: "Page ouverte le 13 déc." });
    expect(deliveryOf({ ...sent, invitedBy: "link", opened: "13 déc." })?.state).toBe("arrived");
  });
  it("tells a notification from a mail, and nothing for whoever wasn't written to", () => {
    expect(deliveryOf({ ...sent, invitedBy: "notif" })?.words).toBe("notification");
    expect(deliveryOf({ ...sent, invited: false, invitedBy: null })).toBeNull();
  });
});
