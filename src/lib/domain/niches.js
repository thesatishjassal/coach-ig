/**
 * Who Falcoon is for: two groups, the kinds of work in each, and the jobs in each kind. The key of each
 * kind picks its starter wording in page-content.js. To add a job, add it to roles.
 */
export const NICHES = [
  {
    group: "Coaches",
    kinds: [
      {
        key: "training",
        label: "Fitness",
        roles: ["Personal trainer", "Strength coach", "Group class instructor"],
      },
      {
        key: "yoga",
        label: "Mind and body",
        roles: ["Yoga teacher", "Pilates teacher", "Meditation coach", "Breathwork coach"],
      },
      {
        key: "nutrition",
        label: "Nutrition",
        roles: ["Nutrition coach", "Registered nutritionist", "Weight management coach"],
      },
      {
        key: "wellbeing",
        label: "Wellbeing",
        roles: ["Health coach", "Lifestyle coach", "Sleep coach", "Stress coach"],
      },
      {
        key: "life",
        label: "Life and performance",
        roles: ["Life coach", "Career coach", "Mindset coach"],
      },
    ],
  },
  {
    group: "Therapists",
    kinds: [
      {
        key: "counselling",
        label: "Talking therapies",
        roles: ["Counsellor", "Psychotherapist", "CBT therapist", "Practitioner psychologist"],
      },
      {
        key: "physio",
        label: "Physical and rehab",
        roles: ["Physiotherapist", "Occupational therapist"],
      },
      {
        key: "speech",
        label: "Speech and creative",
        roles: ["Speech and language therapist", "Art therapist", "Music therapist"],
      },
      { key: "complementary", label: "Complementary", roles: ["Hypnotherapist"] },
    ],
  },
];

const KINDS = NICHES.flatMap(({ kinds }) => kinds);
export const kindOf = (key) => KINDS.find((kind) => kind.key === key);

/** Titles the law keeps for people on the HCPC register. */
const PROTECTED = [
  "Practitioner psychologist",
  "Physiotherapist",
  "Occupational therapist",
  "Speech and language therapist",
  "Art therapist",
  "Music therapist",
];
export const isProtected = (role) => PROTECTED.includes(role);
