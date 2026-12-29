/**
 * What a coach pays Falcoon: their plan, how they pay, who the receipts are made out to, and the receipts.
 * It is kept in account.billing. Nothing here takes money: that needs a payment company on your server.
 */
import { PLAN } from "@/lib/company";
import { fail } from "./errors";
import { addDays } from "./time";

export const CYCLES = {
  month: { name: "Monthly", price: PLAN.price, per: "a month" },
  year: { name: "Yearly", price: PLAN.yearly, per: "a year" },
};
export const BRANDS = ["Visa", "Mastercard", "American Express", "Maestro", "Card"];

const text = (value, max) =>
  String(value ?? "")
    .trim()
    .slice(0, max);
const email = (value) => {
  const v = text(value, 120);
  if (!/^\S+@\S+\.\S+$/.test(v)) fail("Check the email address");
  return v;
};
const last4 = (value) => (/^\d{4}$/.test(value) ? value : fail("Check the number"));

/** True once the month on a card, such as 08/29, is over. */
export function cardExpired(expires, now) {
  const [month, year] = expires.split("/").map(Number);
  return Date.UTC(2000 + year, month, 1) <= now;
}

/** The coach's billing, with everything they haven't filled in yet. */
export function billingOf(account) {
  const { details, ...saved } = account.billing ?? {};
  return {
    cycle: "month",
    method: null,
    receipts: [],
    renews: "",
    cancelledAt: "",
    ...saved,
    details: {
      name: account.business || account.name,
      email: account.email,
      address: "",
      vatNo: "",
      ...details,
    },
  };
}

export function methodName(method) {
  if (!method) return "";
  if (method.kind === "paypal") return `PayPal, ${method.email}`;
  if (method.kind === "debit") return `Direct Debit, account ending ${method.last4}`;
  return `${method.brand} ending ${method.last4}`;
}

/** Only what is needed to recognise it again. A full card or account number is never kept, even if sent. */
const METHODS = {
  card: (p, now) => {
    if (!/^(0[1-9]|1[0-2])\/\d\d$/.test(p.expires)) fail("Check the expiry date");
    if (cardExpired(p.expires, now)) fail("That card has expired");
    return {
      brand: BRANDS.includes(p.brand) ? p.brand : "Card",
      last4: last4(p.last4),
      expires: p.expires,
    };
  },
  debit: (p) => ({ last4: last4(p.last4), name: text(p.name, 80) || fail("Add the account name") }),
  paypal: (p) => ({ email: email(p.email) }),
};

const change = (s, values) => {
  s.account.billing = { ...s.account.billing, ...values };
};

export const billingActions = {
  savePlan: (s, p) => {
    if (!Object.hasOwn(CYCLES, p.cycle)) fail("Pick a plan");
    change(s, { cycle: p.cycle, cancelledAt: "" });
  },
  cancelPlan: (s, _p, now) => change(s, { cancelledAt: new Date(now).toISOString() }),
  savePayMethod: (s, p, now) => {
    if (!Object.hasOwn(METHODS, p.kind)) fail("Pick a way to pay");
    change(s, { method: { kind: p.kind, ...METHODS[p.kind](p, now) } });
  },
  removePayMethod: (s) => change(s, { method: null }),
  saveBillingDetails: (s, p) => {
    const name = text(p.name, 120);
    if (!name) fail("Add the name for your receipts");
    const details = { name, email: email(p.email), address: text(p.address, 300) };
    change(s, { details: { ...details, vatNo: vatNumber(p.vatNo) } });
  },
};

/** A UK VAT number, tidied to "GB 123 4567 89". Empty is fine. */
export function vatNumber(value) {
  const v = text(value, 30)
    .toUpperCase()
    .replace(/[\s.-]/g, "");
  if (!v) return "";
  const digits = v.replace(/^GB/, "");
  if (!/^(\d{9}|\d{12})$/.test(digits))
    fail("A UK VAT number has 9 digits, such as GB 123 4567 89");
  return `GB ${digits.replace(/^(\d{3})(\d{4})(\d{2})(\d*)$/, "$1 $2 $3 $4").trim()}`;
}

/** What a receipt looks like, for a coach who has none yet. */
export function exampleReceipt(account, today) {
  const { cycle, method } = billingOf(account);
  return {
    no: "example",
    example: true,
    at: today,
    to: addDays(today, cycle === "year" ? 364 : 29),
    cycle,
    total: CYCLES[cycle].price,
    paidBy: methodName(method) || "Visa ending 4242",
  };
}

export const receiptOf = (account, no, today) =>
  no === "example"
    ? exampleReceipt(account, today)
    : billingOf(account).receipts.find((receipt) => receipt.no === no);
