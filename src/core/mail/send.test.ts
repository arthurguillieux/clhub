import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { whyNotSent } from "./failure";

const send = vi.fn();
const kept = vi.fn();
vi.mock("./client", () => ({ getMailClient: () => ({ emails: { send } }), requireMailFrom: () => "club@example.com" }));
vi.mock("@/core/db/client", () => ({ db: { insert: () => ({ values: kept }) } }));
import { sendMail } from "./send";

const mail = { to: "a@example.com", subject: "s", react: createElement("p"), devFallbackMessage: "" };

describe("a mail the sending service refuses", () => {
  beforeEach(() => vi.stubEnv("RESEND_API_KEY", "re_fake"));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it("says why, and keeps a trace without the address", async () => {
    send.mockResolvedValue({ data: null, error: { name: "daily_quota_exceeded", message: "no more for a@example.com" } });
    const error = await sendMail(mail).catch((e: unknown) => e);
    expect(whyNotSent(error)).toContain("limite de mails du jour");
    expect(kept.mock.calls[0]![0].message).toBe("daily_quota_exceeded: no more for <adresse>");
  });

  it("tries again when there were only too many at once", async () => {
    vi.useFakeTimers();
    send.mockResolvedValueOnce({ data: null, error: { name: "rate_limit_exceeded", message: "" } }).mockResolvedValueOnce({ data: { id: "m1" }, error: null });
    const done = sendMail(mail);
    await vi.advanceTimersByTimeAsync(1300);
    expect(await done).toBe("m1");
  });
});
