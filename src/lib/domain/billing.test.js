import { describe, expect, it } from "vitest";
import { sampleCoach } from "@/server/seed/coach";
import { billingOf, exampleReceipt, vatNumber } from "./billing";
import { apply, publicView } from "./booking";

const NOW = Date.parse("2027-01-05T09:00:00Z");
const coach = () => sampleCoach(NOW, true);
const act = (state, action, payload) => apply(state, action, payload, NOW).state;

describe("the plan", () => {
  it("starts monthly, and can change, stop and start again", () => {
    let state = coach();
    expect(billingOf(state.account)).toMatchObject({ cycle: "month", cancelledAt: "" });
    state = act(state, "savePlan", { cycle: "year" });
    state = act(state, "cancelPlan");
    expect(billingOf(state.account)).toMatchObject({ cycle: "year" });
    expect(billingOf(state.account).cancelledAt).not.toBe("");
    state = act(state, "savePlan", { cycle: "month" });
    expect(billingOf(state.account)).toMatchObject({ cycle: "month", cancelledAt: "" });
    expect(() => act(state, "savePlan", { cycle: "toString" })).toThrow("Pick a plan");
  });

  it("never keeps a full card number, even if one is sent", () => {
    const sent = {
      kind: "card",
      brand: "Visa",
      last4: "4242",
      expires: "08/29",
      number: "4242424242424242",
      cvc: "123",
    };
    const state = act(coach(), "savePayMethod", sent);
    expect(state.account.billing.method).toEqual({
      kind: "card",
      brand: "Visa",
      last4: "4242",
      expires: "08/29",
    });
    expect(() => act(state, "savePayMethod", { ...sent, last4: sent.number })).toThrow();
    expect(() => act(state, "savePayMethod", { ...sent, expires: "12/26" })).toThrow("expired");
  });

  it("is never on the public page", () => {
    const text = JSON.stringify(publicView(sampleCoach(NOW), NOW));
    expect(text).not.toContain("4242");
    expect(text).not.toContain("Sample Insurance");
  });

  it("has an example receipt that is marked as one", () => {
    expect(exampleReceipt(coach().account, "2027-01-05")).toMatchObject({
      example: true,
      total: 99,
    });
  });
});

describe("UK business details", () => {
  const save = (more) =>
    act(coach(), "saveInvoice", { on: true, legal: "Ana Reed Ltd", rate: 20, ...more });

  it("shows a limited company on its page, and nothing for a sole trader", () => {
    const limited = save({
      kind: "limited",
      companyNo: "sc 123456",
      registered: "Scotland",
      address: "1 High Street\nLeeds",
    });
    expect(publicView(limited, NOW).company).toEqual({
      name: "Ana Reed Ltd",
      number: "SC123456",
      place: "Scotland",
      address: "1 High Street, Leeds",
    });
    expect(publicView(save({ kind: "sole" }), NOW).company).toBeNull();
    expect(() => save({ kind: "limited", companyNo: "123" })).toThrow("8 characters");
  });

  it("tidies a VAT number and refuses a wrong one", () => {
    expect(vatNumber("gb123456789")).toBe("GB 123 4567 89");
    expect(vatNumber("")).toBe("");
    expect(() => vatNumber("12345")).toThrow("9 digits");
    expect(() => save({ tax: "VAT", taxNo: "" })).toThrow("Add your VAT number");
  });
});
