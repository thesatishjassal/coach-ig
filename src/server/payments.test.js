import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyStripeSignature } from "./payments";

const secret = "whsec_test";
const body = '{"type":"payment_intent.succeeded"}';
function sign(time, text = body) {
  const v1 = crypto.createHmac("sha256", secret).update(`${time}.${text}`).digest("hex");
  return `t=${time},v1=${v1}`;
}

describe("Stripe webhooks", () => {
  const now = Math.floor(Date.now() / 1000);
  it("accepts a message Stripe signed just now", () => {
    expect(verifyStripeSignature(body, sign(now), secret)).toBe(true);
  });
  it("refuses a changed, old, unsigned or unconfigured message", () => {
    expect(verifyStripeSignature(`${body} `, sign(now), secret)).toBe(false);
    expect(verifyStripeSignature(body, sign(now - 3600), secret)).toBe(false);
    expect(verifyStripeSignature(body, null, secret)).toBe(false);
    expect(verifyStripeSignature(body, sign(now), undefined)).toBe(false);
  });
});
