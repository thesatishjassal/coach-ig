/**
 * What UK clients look for in a coach: qualifications, membership, insurance, first aid, a DBS check and
 * ICO registration. Kept in account.pro, and shown on the public page only if the coach says so.
 */
import { fail } from "./errors";
import { addDays } from "./time";

/** Suggestions by type of coach. Any other name can be typed instead. */
export const BODIES = {
  training: ["CIMSPA"],
  yoga: ["British Wheel of Yoga", "Yoga Alliance Professionals"],
  nutrition: ["Association for Nutrition", "Health and Care Professions Council (HCPC)"],
  physio: [
    "Health and Care Professions Council (HCPC)",
    "Chartered Society of Physiotherapy",
    "Royal College of Occupational Therapists",
  ],
  counselling: ["BACP", "UKCP", "NCPS", "BABCP", "Health and Care Professions Council (HCPC)"],
  wellbeing: ["UK Health Coaches Association"],
  speech: [
    "Health and Care Professions Council (HCPC)",
    "Royal College of Speech and Language Therapists",
    "British Association of Art Therapists",
  ],
  complementary: [
    "Complementary and Natural Healthcare Council (CNHC)",
    "National Council for Hypnotherapy",
  ],
  life: ["Association for Coaching", "EMCC UK", "International Coaching Federation"],
};

const BLANK = {
  qualification: "",
  body: "",
  member: "",
  insurer: "",
  insuredUntil: "",
  firstAidUntil: "",
  dbs: "",
  ico: "",
  show: false,
};
export const proOf = (account) => ({ ...BLANK, ...account.pro });

const text = (value, max) =>
  String(value ?? "")
    .trim()
    .slice(0, max);
const day = (value) => {
  const v = text(value, 10);
  if (v && (!/^\d{4}-\d\d-\d\d$/.test(v) || isNaN(Date.parse(v)))) fail("Check the date");
  return v;
};

export const professionalActions = {
  savePro: (s, p) => {
    s.account.pro = {
      qualification: text(p.qualification, 100),
      body: text(p.body, 80),
      member: text(p.member, 40),
      insurer: text(p.insurer, 80),
      insuredUntil: day(p.insuredUntil),
      firstAidUntil: day(p.firstAidUntil),
      dbs: day(p.dbs),
      ico: text(p.ico, 20).toUpperCase(),
      show: !!p.show,
    };
  },
};

/** The lines for the public page. Anything that has run out is left off. */
export function publicPro(account, today) {
  const pro = proOf(account);
  if (!pro.show) return [];
  return [
    pro.qualification,
    pro.body && `${pro.body} member${pro.member ? `, number ${pro.member}` : ""}`,
    pro.insuredUntil >= today && "Insured",
    pro.firstAidUntil >= today && "First aid trained",
    pro.dbs && pro.dbs <= today && "DBS checked",
  ].filter(Boolean);
}

/** What has run out, or will within 30 days: { label, day, over }. */
export function proAlerts(account, today) {
  const pro = proOf(account);
  return [
    ["Insurance", pro.insuredUntil],
    ["First aid", pro.firstAidUntil],
  ]
    .filter(([, until]) => until && until <= addDays(today, 30))
    .map(([label, until]) => ({ label, day: until, over: until < today }));
}
