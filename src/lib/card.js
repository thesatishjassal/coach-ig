/** Checks a card in the browser, so the full number never has to leave it. */
import { cardExpired } from "./domain/billing";
import { say } from "./domain/errors";

const digits = (value) => String(value ?? "").replace(/\D/g, "");

export function brandOf(number) {
  const n = digits(number);
  if (/^4/.test(n)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(n)) return "Mastercard";
  if (/^3[47]/.test(n)) return "American Express";
  if (/^(5018|5020|5038|6304|6759|676)/.test(n)) return "Maestro";
  return "Card";
}

/** 4242424242424242 as 4242 4242 4242 4242, and American Express as 3782 822463 10005. */
export function spaceCard(value) {
  const n = digits(value).slice(0, 19);
  if (brandOf(n) === "American Express")
    return [n.slice(0, 4), n.slice(4, 10), n.slice(10, 15)].filter(Boolean).join(" ");
  return n.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function spaceExpiry(value) {
  let n = digits(value).slice(0, 4);
  if (/^[2-9]/.test(n)) n = `0${n}`.slice(0, 4);
  return n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n;
}

export const spaceSortCode = (value) =>
  digits(value)
    .slice(0, 6)
    .replace(/(\d{2})(?=\d)/g, "$1-");

/** The check digit every real card number has, which catches most typing mistakes. */
export function cardNumberOk(value) {
  const n = digits(value);
  if (n.length < 12 || n.length > 19) return false;
  const sum = [...n].reverse().reduce((total, digit, i) => {
    const d = i % 2 ? digit * 2 : +digit;
    return total + (d > 9 ? d - 9 : d);
  }, 0);
  return sum % 10 === 0;
}

/** What may be saved about a card: never the number or the security code. */
export function cardToSave({ number, expires, cvc }, now = Date.now()) {
  if (!cardNumberOk(number)) throw say("Check the card number");
  if (!/^(0[1-9]|1[0-2])\/\d\d$/.test(expires)) throw say("Check the expiry date");
  if (cardExpired(expires, now)) throw say("That card has expired");
  const brand = brandOf(number);
  if (digits(cvc).length !== (brand === "American Express" ? 4 : 3))
    throw say("Check the security code");
  return { kind: "card", brand, last4: digits(number).slice(-4), expires };
}

export function debitToSave({ name, sort, account, agree }) {
  if (digits(sort).length !== 6) throw say("A sort code has 6 digits");
  if (digits(account).length !== 8) throw say("A UK account number has 8 digits");
  if (!agree) throw say("Please confirm you’re the account holder");
  return { kind: "debit", name, last4: digits(account).slice(-4) };
}
