import { expect, it } from "vitest";
import { proAlerts, publicPro } from "./professional";

const today = "2027-01-05";
const pro = {
  qualification: "Level 3 Personal Trainer",
  body: "CIMSPA",
  member: "12345",
  insurer: "An insurer",
  insuredUntil: "2027-01-20",
  firstAidUntil: "2027-01-04",
  dbs: "2026-03-01",
  ico: "ZA000000",
  show: true,
};

it("shows only what is still true, and only when the coach says so", () => {
  expect(publicPro({ pro }, today)).toEqual([
    "Level 3 Personal Trainer",
    "CIMSPA member, number 12345",
    "Insured",
    "DBS checked",
  ]);
  expect(publicPro({ pro: { ...pro, show: false } }, today)).toEqual([]);
  expect(publicPro({}, today)).toEqual([]);
});

it("warns 30 days before something runs out, and after", () => {
  expect(proAlerts({ pro }, today)).toEqual([
    { label: "Insurance", day: "2027-01-20", over: false },
    { label: "First aid", day: "2027-01-04", over: true },
  ]);
  expect(proAlerts({}, today)).toEqual([]);
});
