/**
 * The one place that reads and writes data/. Each coach has their own folder, connections and counts:
 * k1, the first coach, uses data/ itself, and the rest are in data/coaches/.
 *
 * Next.js can load this module more than once in a process (pages, route handlers, instrumentation),
 * so the live state sits on globalThis. In development, restart the server after editing src/server.
 */
import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PLAN } from "@/lib/company";
import * as Admin from "@/lib/domain/admin";
import * as Auto from "@/lib/domain/automation";
import { billingOf, CYCLES, methodName } from "@/lib/domain/billing";
import * as Store from "@/lib/domain/booking";
import { messageOf } from "@/lib/domain/errors";
import { FOUNDER_NOTICE, pageNotice } from "@/lib/page-status";
import * as Types from "@/lib/domain/page-content";
import { SHOWCASE } from "@/lib/showcase";
import { createAccounts } from "./accounts";
import { checkConfig, DATA_DIR, DEMO, SITE_URL } from "./config";
import { createIntegrations } from "./integrations";
import { sampleAdmin } from "./seed/admin";
import { sampleCoach } from "./seed/coach";

const LINK_LABELS = {
  stripe: "Stripe",
  paypal: "PayPal",
  google: "Google Meet",
  zoom: "Zoom",
};

function writeJson(file, value) {
  fs.writeFileSync(`${file}.tmp`, `${JSON.stringify(value, null, 2)}\n`);
  fs.renameSync(`${file}.tmp`, file);
}

function writeState(dir, old, next) {
  for (const name of Store.FILES) {
    if (old && JSON.stringify(next[name]) === JSON.stringify(old[name])) continue;
    writeJson(path.join(dir, `${name}.json`), next[name]);
  }
}

export class Coach {
  id;
  slug;
  dir;
  integrations;
  /** How many public requests came in this hour, from everyone and from each visitor. */
  asked = { hour: 0, all: 0, by: new Map() };
  seen = {};
  started = new Set();

  constructor(id, slug, dir) {
    this.id = id;
    this.slug = slug;
    this.dir = dir;
    this.ensureFile("page", Types.blank());
    this.ensureFile("auto", Auto.blank());
    this.integrations = createIntegrations({
      DATA: dir,
      id,
      env: SHOWCASE ? {} : process.env, // the preview never emails anyone or takes money
      demo: DEMO,
      site: () => this.site,
      root: () => SITE_URL,
      read: () => this.read(),
      change: (action, payload) => this.change(action, payload).result,
    });
  }

  file(name) {
    return path.join(this.dir, `${name}.json`);
  }

  ensureFile(name, value) {
    if (!fs.existsSync(this.file(name))) writeJson(this.file(name), value);
  }

  get site() {
    return `${SITE_URL}/${this.slug}`;
  }

  read() {
    const state = Object.fromEntries(
      Store.FILES.map((name) => [name, JSON.parse(fs.readFileSync(this.file(name), "utf8"))]),
    );
    state.auto = Auto.fill(state.auto);
    return state;
  }

  /** The same records, only to look at. Kept in memory until something changes, so never edit them. */
  look() {
    return (this.kept ??= this.read());
  }

  write(old, next) {
    writeState(this.dir, old, next);
    this.kept = null;
  }

  change(action, payload) {
    const old = this.read();
    const out = Store.apply(old, action, payload, Date.now());
    this.write(old, out.state);
    return out;
  }

  /** Sends anything that has just become due. */
  soon() {
    setImmediate(() => void this.integrations.tick());
  }

  /**
   * Counts a public request. False when this visitor has sent too many this hour, or everyone together
   * has. One booking takes about three. People on the same phone network can share an address.
   */
  allowRequest(who) {
    const hour = Math.floor(Date.now() / 36e5);
    if (this.asked.hour !== hour) this.asked = { hour, all: 0, by: new Map() };
    const mine = this.asked.by.get(who) ?? 0;
    if (mine >= 200 || this.asked.all >= 20_000) return false;
    this.asked.by.set(who, mine + 1);
    this.asked.all++;
    return true;
  }

  /* Visits are counted on this server, with no cookies and nothing about the person. */
  count(what) {
    const day = Store.dayOf(Date.now(), this.look().account.timezone);
    (this.seen[day] ??= { v: 0, s: 0 })[what]++;
  }

  countVisit() {
    this.count("v");
  }

  countStart(token) {
    if (!token || this.started.has(token)) return;
    this.started.add(token);
    this.count("s");
  }

  saveCounts() {
    const seen = this.seen;
    this.seen = {};
    for (const [day, counts] of Object.entries(seen)) this.change("event.stat", { day, ...counts });
    if (this.started.size > 5000) this.started.clear();
  }

  /** Publishable payment details, safe for the public page. */
  paymentOptions() {
    const options = {};
    const links = this.look().auto.links;
    const stripe = this.integrations.stripeKeys();
    const paypal = this.integrations.paypalKeys();
    if (stripe) {
      options.stripe = stripe.pk;
      if (stripe.acct) options.stripeAccount = stripe.acct;
    }
    if (paypal && links.paypal?.on) {
      options.paypal = links.paypal.pub;
      if (paypal.merchant) options.paypalMerchant = paypal.merchant;
    }
    return options;
  }
}

function createRuntime() {
  checkConfig();
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const accounts = createAccounts(DATA_DIR);
  const coaches = new Map();
  const adminFile = path.join(DATA_DIR, "admin.json");
  const accountFile = path.join(DATA_DIR, "account.json");
  const dirOf = (id) => (id === "k1" ? DATA_DIR : path.join(DATA_DIR, "coaches", id));

  /* an empty start for a real coach, or a full sample for the preview */
  const now = Date.now();
  if (!fs.existsSync(accountFile)) writeState(DATA_DIR, null, sampleCoach(now, !SHOWCASE));
  if (!fs.existsSync(adminFile))
    writeJson(adminFile, SHOWCASE ? sampleAdmin(now) : Admin.blank(now));
  /* the coach who was here before logins */
  const firstName = JSON.parse(fs.readFileSync(accountFile, "utf8")).name;
  if (!accounts.coach("k1") && firstName !== "Your name") accounts.addCoach(firstName, "k1");

  function open(account) {
    let coach = coaches.get(account.id);
    if (!coach) {
      coach = new Coach(account.id, account.slug, dirOf(account.id));
      coaches.set(account.id, coach);
    }
    return coach;
  }
  const byId = (id) => {
    const account = accounts.coach(id);
    return account ? open(account) : null;
  };
  const bySlug = (slug) => {
    const account = accounts.bySlug(slug);
    return account ? open(account) : null;
  };
  const all = () => accounts.coaches().map(open);

  /** A new coach: their own folder, one starter session, and a place in Falcoon's list, waiting for approval. */
  const newCoach = (coach, who) => {
    const dir = dirOf(coach.id);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const state = sampleCoach(Date.now(), true);
    Object.assign(state.account, who);
    state.services = [
      {
        ...state.services[0],
        name: "First session",
        price: 50,
        image: "",
        video: "",
        faqs: [],
        summary: "Not sure where to start? Start here.",
        detail: "We talk through where you are now and what you want, and agree your next step.",
        includes: [
          "60 minutes one to one on video",
          "Time for all your questions",
          "A clear next step to take away",
        ],
      },
    ];
    writeState(dir, null, state);
  };

  /* ---- Falcoon's own list of coaches ---- */
  let listed = null;
  const saveAdmin = (file) => {
    writeJson(adminFile, file);
    listed = null;
  };
  /** The same list, only to look at. */
  const lookAdmin = () => (listed ??= readAdmin());

  function readAdmin() {
    const file = JSON.parse(fs.readFileSync(adminFile, "utf8"));
    const missing = accounts
      .coaches()
      .filter((c) => c.id !== "k1" && !file.coaches.some((x) => x.id === c.id));
    for (const c of missing) {
      const user = accounts.userOf(c.id);
      file.coaches.push({
        id: c.id,
        name: user?.name || c.slug,
        business: "",
        type: "",
        place: "",
        photo: "",
        status: "new",
        fee: PLAN.price,
        email: user?.email || "",
        phone: "",
        joined: c.createdAt,
        approvedAt: "",
        liveAt: "",
        steps: {},
        answers: {},
        pays: [],
        meets: "",
        note: "",
        why: "",
      });
    }
    if (missing.length) saveAdmin(file);
    return file;
  }

  /** Every real coach's name, sessions sold and connections. Never their private notes about clients. */
  function adminView(source) {
    const file = structuredClone(source);
    for (const record of file.coaches) {
      const coach = byId(record.id);
      if (!coach) continue;
      record.slug = coach.slug;
      const state = coach.look();
      record.finished = state.page.published;
      const billing = billingOf(state.account);
      record.plan = state.account.billing && {
        name: CYCLES[billing.cycle].name,
        paysBy: methodName(billing.method),
        cancelledAt: billing.cancelledAt,
      };
      if (record.id === "k1") continue;
      const on = (name) => !!state.auto.links[name]?.on;
      const offer = state.services.find((service) => service.on);
      const pays = ["stripe", "paypal"].filter(on).map((name) => LINK_LABELS[name]);
      const photo = state.page.photo;
      Object.assign(record, {
        name: state.account.name,
        business: state.account.business,
        email: state.account.email || record.email,
        phone: state.account.phone,
        type: state.page.type || record.type,
        place: state.page.place || "",
        photo: photo.startsWith("data:") ? `/admin/photo?c=${record.id}` : photo,
        pays,
        meets: ["google", "zoom"].filter(on).map((name) => LINK_LABELS[name])[0] || "",
        answers: {
          ...record.answers,
          offer: offer ? `${offer.name}, ${offer.minutes} minutes, £${offer.price}` : "",
          payments: pays.join(" and ") || "Not connected yet",
          assets: photo ? "Photo added" : "No photo yet",
        },
      });
      for (const booking of state.bookings) {
        if (booking.status === "cancelled" && booking.payment !== "refunded") continue;
        const client = state.clients.find((x) => x.id === booking.clientId);
        file.sales.push({
          id: `${record.id}-${booking.id}`,
          coachId: record.id,
          client: client?.name || "",
          email: client?.email || "",
          what: booking.service,
          amount: booking.price,
          status: booking.payment,
          at: booking.createdAt,
        });
      }
    }
    return Admin.join(file, byId("k1")?.look() ?? null);
  }

  const admin = {
    state() {
      const file = readAdmin();
      if (Admin.sweep(file, Date.now())) saveAdmin(file);
      return adminView(file);
    },
    apply(action, payload) {
      const out = Admin.apply(
        readAdmin(),
        action,
        payload,
        Date.now(),
        byId("k1")?.look().account.name,
      );
      saveAdmin(out.state);
      return { state: adminView(out.state), result: out.result };
    },
  };

  /* ---- a page is open only while Falcoon has it live and the coach has it switched on ---- */
  function statusOf(coach) {
    const file = lookAdmin();
    if (coach.id === "k1") return Admin.shut(file) ? "off" : "live";
    return file.coaches.find((c) => c.id === coach.id)?.status || "new";
  }
  const isShut = (coach) => statusOf(coach) !== "live";
  const isOpen = (coach) => coach.look().page.published && !isShut(coach);

  /** What the coach's own dashboard gets. */
  const dashboardState = (coach, state = coach.look()) => ({
    ...state,
    status: statusOf(coach),
  });

  /**
   * What the public page shows: the same for every visitor. The coach and Falcoon also see a page that
   * isn't open yet, and a visitor's token keeps the time they are holding free for them.
   */
  function publicPage(coach, { owner = false, founder = false, token } = {}) {
    const state = coach.look();
    if (!isOpen(coach) && !owner && !founder) {
      const { brand } = Types.fill(state.page);
      return {
        closed: true,
        now: Date.now(),
        name: state.account.name,
        page: { brand },
        services: [],
      };
    }
    const view = Store.publicView(state, Date.now(), token);
    /* only the coach and Falcoon get here while the page is closed: this tells them why */
    view.notice =
      founder && !owner
        ? isOpen(coach)
          ? null
          : FOUNDER_NOTICE
        : pageNotice({ status: statusOf(coach), published: state.page.published });
    /* uploaded pictures are fetched on their own, not repeated inside the page. A new picture gets a
       new address, so browsers can keep the old one */
    const picture = (source, key = "me") => {
      if (!source.startsWith("data:")) return source;
      const version = crypto.createHash("sha1").update(source).digest("base64url").slice(0, 10);
      return `/${coach.slug}/page/photo?s=${key}&v=${version}`;
    };
    return {
      ...view,
      ...coach.paymentOptions(),
      mine: owner,
      page: {
        ...view.page,
        photo: picture(view.page.photo),
        logo: picture(view.page.logo, "logo"),
      },
      services: view.services.map((service) => ({
        ...service,
        image: picture(service.image, service.id),
      })),
    };
  }

  /* ---- background work ---- */
  const everyone = (work) => {
    for (const account of accounts.coaches()) {
      try {
        work(open(account));
      } catch (error) {
        console.error(`Coach ${account.id}:`, messageOf(error));
      }
    }
  };
  let jobs = false;
  function startJobs() {
    if (jobs) return;
    jobs = true;
    const tickAll = () => everyone((coach) => void coach.integrations.tick());
    setInterval(() => everyone((coach) => coach.saveCounts()), 20_000).unref();
    setInterval(tickAll, 30_000).unref();
    setTimeout(tickAll, 1_500).unref();
  }

  /** Sends Falcoon's own email, whichever coach it is about. */
  const falcoonMail = async (to, subject, text) => {
    const coach = all()[0];
    if (!coach) throw new Error("There is no coach yet");
    await coach.integrations.falcoonMail(to, subject, text);
  };

  return {
    startedAt: now,
    accounts,
    byId,
    bySlug,
    all,
    newCoach,
    admin,
    statusOf,
    isShut,
    isOpen,
    dashboardState,
    publicPage,
    startJobs,
    falcoonMail,
    /**
     * Changes each time the server starts, so an old practice cookie stops working. The preview runs
     * as several servers at once, and its sample account is open to everyone, so there it is fixed.
     */
    sampleKey: SHOWCASE ? "preview" : crypto.randomBytes(18).toString("hex"),
  };
}

const holder = globalThis;

export function getRuntime() {
  /* the preview starts afresh every hour, so nothing a visitor typed stays */
  if (SHOWCASE && Date.now() - holder.__falcoon?.startedAt > 36e5) {
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
    holder.__falcoon = null;
  }
  return (holder.__falcoon ??= createRuntime());
}
