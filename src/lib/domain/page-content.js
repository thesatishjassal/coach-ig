/**
 * Starters for each type of coach: occupation, a brand colour, wording and common questions.
 * A coach's own words always win; anything left empty uses the starter.
 */

const meet = {
  q: "How do we meet?",
  a: "By video call. You get the link as soon as you book, and it works on a phone, tablet or laptop.",
};
const pay = {
  q: "How do I pay?",
  a: "Pick a time first, then pay online by card. The full price is shown before you book.",
};
const move = {
  q: "Can I move or cancel?",
  a: "Yes. Tell me at least 24 hours before and we\u2019ll find another time.",
};
const t = (label, brand, line, mine, note) => ({
  label,
  role: label,
  brand,
  line,
  thanks: "I\u2019m really looking forward to meeting you.",
  faqs: [mine, meet, pay, move],
  note: note || "",
});
/* the long landing page: what they're feeling, what you'll work on, how it goes */
const steps = (t, d) => [
  {
    q: "Pick a time",
    a: "Choose a session and a time that suits you. It takes about a minute.",
  },
  { q: "We meet online", a: "Just you and me on a call. Come as you are." },
  { q: t, a: d },
];
const TALK = {
  nutrition: {
    pains: [
      "You start again every Monday, and by Thursday it\u2019s gone.",
      "You know what to eat. You just can\u2019t keep it up.",
      "Dinner is whatever\u2019s quickest, and then you feel bad about it.",
      "You\u2019re tired of being hungry, strict or both.",
    ],
    gains: [
      "Meals you enjoy and have time to make",
      "A plan for the days that go wrong",
      "Shopping without second-guessing everything",
      "Eating out without the guilt",
    ],
    steps: steps(
      "You leave with a plan",
      "A simple plan for your week, written down, so you know what to do on Monday.",
    ),
  },
  training: {
    pains: [
      "You pay for a gym you hardly go to.",
      "You start strong, then life gets in the way.",
      "You\u2019re not sure you\u2019re doing it right, so you hold back.",
      "You\u2019re done with plans made for someone with three free hours.",
    ],
    gains: [
      "Good form, so you can push with confidence",
      "A plan that fits the time and kit you have",
      "Getting stronger week by week",
      "Someone who notices when you don\u2019t turn up",
    ],
    steps: steps(
      "You leave with a plan",
      "You know what to do, how to do it and when, until we meet again.",
    ),
  },
  yoga: {
    pains: [
      "You feel stiff by the time you sit down for breakfast.",
      "You\u2019ve been in a class where everyone else knew what to do.",
      "You keep saying you\u2019ll slow down.",
      "Your head is busy long after the day is over.",
    ],
    gains: [
      "Poses changed to suit your body",
      "Moving with less strain",
      "Breathing you can use anywhere",
      "A short routine you\u2019ll really do",
    ],
    steps: steps("You keep a routine", "A few minutes you can repeat at home, made for you."),
  },
  counselling: {
    pains: [
      "You say you\u2019re fine, because it\u2019s easier.",
      "The same thoughts turn up every night.",
      "You don\u2019t want to worry the people close to you.",
      "Something happened, and you haven\u2019t really talked about it.",
    ],
    gains: [
      "Space to say it out loud",
      "Making sense of what you feel",
      "Going at a pace that suits you",
      "What might help between sessions",
    ],
    steps: steps(
      "You decide what\u2019s next",
      "There\u2019s no pressure to book again. We talk about what would help.",
    ),
  },
  life: {
    pains: [
      "On paper it\u2019s all fine. It doesn\u2019t feel fine.",
      "You\u2019ve been about to make a change for a year.",
      "You\u2019re the one everyone else leans on.",
      "You don\u2019t know what you want, only that it isn\u2019t this.",
    ],
    gains: [
      "Working out what you really want",
      "Making the decision you keep putting off",
      "Small steps you can take this week",
      "Someone to keep you honest",
    ],
    steps: steps(
      "You leave with one step",
      "Something clear to do this week, not a list of twenty.",
    ),
  },
  physio: {
    pains: [
      "You plan your day around what hurts.",
      "It gets better, then it comes back.",
      "You\u2019ve stopped doing something you love.",
      "You\u2019ve searched online and now you\u2019re more worried.",
    ],
    gains: [
      "Understanding what\u2019s going on",
      "What you can safely do today",
      "Exercises that fit into your day",
      "Getting back to what you miss",
    ],
    steps: steps(
      "You leave with a plan",
      "Exercises shown, practised and written down, with what to look out for.",
    ),
  },
  wellbeing: {
    pains: [
      "You\u2019re tired, even after a full night in bed.",
      "You look after everyone else first.",
      "Stress has become your normal.",
      "You know what would help. There\u2019s never time.",
    ],
    gains: [
      "Habits small enough to keep",
      "A calmer end to the day",
      "Making room for yourself",
      "Noticing stress before it builds up",
    ],
    steps: steps(
      "You leave with one habit",
      "One small change to try this week, that fits your day.",
    ),
  },
  speech: {
    pains: [
      "Finding the right words takes all your energy.",
      "You avoid some calls, or some people.",
      "Your child gets upset when they\u2019re not understood.",
      "You don\u2019t know what kind of help you need.",
    ],
    gains: [
      "Understanding what\u2019s going on",
      "Going at a pace that suits you",
      "Activities you can do at home",
      "Other ways to say what you mean",
    ],
    steps: steps("You know what\u2019s next", "What we noticed, and what to practise at home."),
  },
  complementary: {
    pains: [
      "You keep going back to the same habit.",
      "You\u2019ve tried willpower already.",
      "Your mind won\u2019t switch off.",
      "You\u2019re curious, and a little unsure.",
    ],
    gains: [
      "Time to slow down",
      "Looking at a habit in a new way",
      "Knowing what to expect at every step",
      "Something to listen to or practise at home",
    ],
    steps: steps(
      "You decide what\u2019s next",
      "We talk about how it felt, and whether to meet again.",
    ),
  },
  doctor: {
    pains: [
      "You\u2019ve been putting it off for weeks.",
      "You think of the real question once you\u2019ve left the room.",
      "You were given an answer you didn\u2019t quite understand.",
      "You\u2019d just like someone to listen to all of it.",
    ],
    gains: [
      "Time to explain it properly",
      "Clear answers in plain words",
      "What to do next, and when",
      "What to watch out for",
    ],
    steps: steps("You know what\u2019s next", "A clear summary of what we agreed, in writing."),
  },
};
/** The order that sells best: what it is and what it costs first, then why, who, proof and questions. */
export const SECTIONS = ["sessions", "pains", "gains", "about", "reviews", "steps", "faqs"];
/** The starting order before December 2026. Pages the coach never arranged move to the new one. */
const FIRST_ORDER = "pains,about,gains,sessions,steps,reviews,faqs";
const BASICS = {
  nutrition: t("Nutrition coach", "#1f6b43", "Good food shouldn\u2019t feel like hard work.", {
    q: "I have a medical condition. Can I book?",
    a: "Please check with your GP first and tell me before we start. Coaching doesn\u2019t replace medical advice.",
  }),
  training: t(
    "Personal trainer",
    "#c2410c",
    "You\u2019re stronger than you think. Let\u2019s prove it.",
    {
      q: "Do I need a gym?",
      a: "No. Tell me what you have, even if it\u2019s just a mat, and we\u2019ll build around it.",
    },
  ),
  yoga: t("Yoga teacher", "#8a3560", "Come as you are. We\u2019ll start from there.", {
    q: "I\u2019m not flexible. Is that a problem?",
    a: "Not at all. We use cushions, blocks or a chair so each pose works for you.",
  }),
  counselling: t(
    "Counsellor",
    "#23606e",
    "You don\u2019t have to work it all out alone.",
    {
      q: "Is it confidential?",
      a: "Yes, apart from a few legal and safety limits. I explain these in our first session.",
    },
    "This isn\u2019t an emergency service. If you\u2019re in danger, call 999. To talk to someone now, call Samaritans free on 116 123, day or night.",
  ),
  life: t("Life coach", "#9a4a2f", "You already know something has to change.", {
    q: "Is coaching the same as therapy?",
    a: "No. Coaching looks at what you want to do next. If therapy would suit you better, I\u2019ll say so.",
  }),
  physio: t(
    "Physiotherapist",
    "#7a5a22",
    "Pain makes life smaller. Let\u2019s open it up again.",
    {
      q: "Do I need a GP referral?",
      a: "No, you can book directly. If you need hands-on treatment or a scan, I\u2019ll tell you who to see.",
    },
    "Call 999 or go to A&E if you have back pain with new numbness around your genitals or bottom, or trouble peeing or controlling your bowels.",
  ),
  wellbeing: t("Health coach", "#4f6b3a", "Feel like yourself again, one small habit at a time.", {
    q: "Is this medical advice?",
    a: "No. I help you change habits. Please see your GP about symptoms, or if you\u2019re worried about your health.",
  }),
  speech: t(
    "Speech and language therapist",
    "#8a4b2a",
    "There\u2019s more than one way to be heard.",
    {
      q: "Does it work over a video call?",
      a: "Often, yes. If I think meeting in person would suit you better, I\u2019ll tell you.",
    },
  ),
  complementary: t(
    "Hypnotherapist",
    "#6b5238",
    "A quiet hour to work on what you\u2019d like to change.",
    {
      q: "Will I be in control?",
      a: "Yes. You can talk, move or stop at any time.",
    },
    "This doesn\u2019t replace medical care. Please keep taking any medicine you\u2019ve been given, and speak to your GP about symptoms.",
  ),
  doctor: t(
    "Doctor",
    "#5b4636",
    "Take your time. I want to hear all of it.",
    {
      q: "Is this instead of my GP?",
      a: "No. Stay registered with your GP. With your permission, I can write to them after we speak.",
    },
    "This isn\u2019t for emergencies. Call 999 if someone\u2019s life is at risk, or 111 for urgent advice.",
  ),
};
export const T = Object.fromEntries(
  Object.keys(BASICS).map((k) => [k, { ...BASICS[k], ...TALK[k] }]),
);
export const blank = (type) => ({
  type: type && T[type] ? type : "nutrition",
  published: false,
  photo: "",
  photoPosition: "50%",
  logo: "",
  brand: "",
  role: "",
  experience: "",
  place: "",
  languages: "",
  line: "",
  thanks: "",
  about: "",
  whatsapp: false,
  layout: "grid",
  offer: { on: false, percent: 10, ends: "", code: "" },
  pains: [],
  gains: [],
  steps: [],
  email: "",
  address: "",
  instagram: "",
  facebook: "",
  youtube: "",
  privacy: "",
  terms: "",
  sections: SECTIONS.slice(),
  arranged: false,
  hidden: [],
  faqs: [],
  reviews: [],
});
export function fill(page) {
  const b = blank(page?.type),
    s = T[b.type],
    set = Object.fromEntries(Object.entries(page ?? {}).filter(([k, v]) => k in b && v != null));
  const p = { ...b, ...set, note: s.note };
  p.type = b.type;
  p.role = p.role || s.role;
  p.brand = p.brand || s.brand;
  p.line = p.line || s.line;
  p.thanks = p.thanks || s.thanks;
  if (!p.pains.length) p.pains = s.pains;
  if (!p.gains.length) p.gains = s.gains;
  if (!p.steps.length) p.steps = s.steps;
  if (!p.faqs.length) p.faqs = s.faqs;
  if (!p.arranged && p.sections.join() === FIRST_ORDER) p.sections = SECTIONS.slice();
  p.sections = p.sections.filter((k) => SECTIONS.includes(k));
  SECTIONS.forEach((k) => {
    if (!p.sections.includes(k)) p.sections.push(k);
  });
  return p;
}
/* store only what differs from the starter, so changing type changes the rest */
export function own(p) {
  const s = T[p.type],
    o = Object.assign({}, p);
  ["role", "line", "thanks"].forEach((k) => {
    if (o[k] === s[k]) o[k] = "";
  });
  if (o.brand === s.brand) o.brand = "";
  ["pains", "gains", "steps", "faqs"].forEach((k) => {
    if (JSON.stringify(o[k]) === JSON.stringify(s[k])) o[k] = [];
  });
  return o;
}
