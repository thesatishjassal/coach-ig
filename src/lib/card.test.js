import { expect, it } from "vitest";
import { cardToSave, debitToSave, spaceCard, spaceExpiry, spaceSortCode } from "./card";

const NOW = Date.parse("2027-01-05T09:00:00Z");
const card = { number: "4242 4242 4242 4242", expires: "08/29", cvc: "123" };

it("spaces numbers while they are typed", () => {
  expect(spaceCard("4242424242424242")).toBe("4242 4242 4242 4242");
  expect(spaceCard("378282246310005")).toBe("3782 822463 10005");
  expect(spaceExpiry("829")).toBe("08/29");
  expect(spaceSortCode("123456")).toBe("12-34-56");
});

it("keeps only the last four digits", () => {
  expect(cardToSave(card, NOW)).toEqual({
    kind: "card",
    brand: "Visa",
    last4: "4242",
    expires: "08/29",
  });
  const debit = { name: "Ana", sort: "12-34-56", account: "12345678", agree: "on" };
  expect(debitToSave(debit)).toEqual({ kind: "debit", name: "Ana", last4: "5678" });
  expect(() => debitToSave({ ...debit, agree: undefined })).toThrow("account holder");
});

it("says what is wrong", () => {
  expect(() => cardToSave({ ...card, number: "4242 4242 4242 4241" }, NOW)).toThrow("card number");
  expect(() => cardToSave({ ...card, expires: "12/26" }, NOW)).toThrow("expired");
  expect(() => cardToSave({ ...card, expires: "01/27" }, NOW)).not.toThrow();
  expect(() => cardToSave({ ...card, cvc: "12" }, NOW)).toThrow("security code");
});
