/**
 * Logins for coaches and for Falcoon, kept in data/accounts.json on this server.
 * Passwords are never stored, only a scrypt hash. Session cookies and reset links are stored hashed too.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { say } from "@/lib/domain/errors";

const DAY = 864e5,
  sha = (v) => crypto.createHash("sha256").update(String(v)).digest("hex"),
  token = () => crypto.randomBytes(32).toString("base64url");
const TAKEN = [
  "admin",
  "api",
  "assets",
  "auth",
  "connect",
  "data",
  "invoice",
  "login",
  "logout",
  "page",
  "photos",
  "register",
  "forgot",
  "reset",
  "setup",
  "www",
  "help",
  "support",
  "pricing",
  "terms",
  "privacy",
  "blog",
  "falcoon",
];

export function createAccounts(DATA) {
  const FILE = path.join(DATA, "accounts.json");
  let d = { users: [], coaches: [], sessions: {}, resets: {} };
  let seenAt = 0;
  const load = () => {
    let t;
    try {
      t = fs.statSync(FILE).mtimeMs;
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
      return;
    }
    if (t !== seenAt) {
      d = Object.assign(
        { users: [], coaches: [], sessions: {}, resets: {} },
        JSON.parse(fs.readFileSync(FILE, "utf8")),
      );
      seenAt = t;
    }
  }; // also picks up a login made with npm run invite
  load();
  const keep = () => {
    fs.writeFileSync(FILE + ".tmp", JSON.stringify(d, null, 2) + "\n", {
      mode: 0o600,
    });
    fs.renameSync(FILE + ".tmp", FILE);
    seenAt = fs.statSync(FILE).mtimeMs;
  };
  const clean = (v) =>
    String(v || "")
      .trim()
      .toLowerCase();
  const okEmail = (x) => {
    const v = clean(x);
    if (v.length > 200 || !/^[^\s<>,;"]+@[^\s<>,;"]+\.[^\s<>,;"]+$/.test(v))
      throw say("Check the email address");
    return v;
  };
  const okPass = (v) => {
    if (typeof v !== "string" || v.length < 8)
      throw say("Use 8 or more characters for the password");
    if (v.length > 200) throw say("That password is too long");
    return v;
  };
  const scrypt = (p, salt) =>
    new Promise((ok, no) =>
      crypto.scrypt(p, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 }, (e, k) =>
        e ? no(e) : ok(k),
      ),
    );
  const lock = async (p) => {
    const salt = crypto.randomBytes(16).toString("hex");
    return { salt, hash: (await scrypt(p, salt)).toString("hex") };
  };
  const byEmail = (e) => d.users.find((u) => u.email === clean(e)),
    byId = (id) => d.users.find((u) => u.id === id);

  /* wrong passwords: 8 in 15 minutes for one email, then wait */
  const bad = new Map();
  const slow = (k, max) => {
    const t = Date.now(),
      l = (bad.get(k) || []).filter((x) => x > t - 9e5);
    if (l.length >= max)
      throw say("Too many tries. Please wait 15 minutes, or reset your password.");
    return () => {
      l.push(t);
      bad.set(k, l);
      if (bad.size > 5000) bad.delete(bad.keys().next().value ?? "");
    };
  };

  function slugFor(name) {
    const base =
      clean(name)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40) || "coach";
    let s = base;
    for (let i = 2; TAKEN.includes(s) || d.coaches.some((c) => c.slug === s); i++)
      s = base + "-" + i;
    return s;
  }
  function addCoach(name, id) {
    const c = {
      id: id || "k" + (Math.max(1000, ...d.coaches.map((x) => +x.id.slice(1) || 0)) + 1),
      slug: slugFor(name),
      createdAt: new Date().toISOString(),
    };
    d.coaches.push(c);
    return c;
  }
  const newUser = (o) => {
    const u = Object.assign(
      {
        id: "u" + crypto.randomBytes(8).toString("hex"),
        createdAt: new Date().toISOString(),
      },
      o,
    );
    d.users.push(u);
    return u;
  };
  const link = (u, ms) => {
    const t = token();
    Object.keys(d.resets).forEach((k) => {
      if (d.resets[k].until < Date.now() || d.resets[k].user === u.id) delete d.resets[k];
    });
    d.resets[sha(t)] = { user: u.id, until: Date.now() + ms };
    keep();
    return t;
  };
  const endAll = (u) =>
    Object.keys(d.sessions).forEach((k) => {
      if (d.sessions[k].user === u.id) delete d.sessions[k];
    });

  const api = {
    coaches: () => d.coaches,
    bySlug: (s) => d.coaches.find((c) => c.slug === s),
    coach: (id) => d.coaches.find((c) => c.id === id),
    addCoach: (n, id) => {
      const c = addCoach(n, id);
      keep();
      return c;
    },
    throttle: slow,
    async register(p, make) {
      const name = String(p.name || "")
        .trim()
        .slice(0, 80);
      if (name.length < 2) throw say("Add your name");
      const email = okEmail(p.email),
        password = okPass(p.password);
      const h = await lock(password);
      if (byEmail(email)) throw say("You already have an account with this email. Please log in.");
      const c = addCoach(name);
      make(c, { name, email });
      const u = newUser(Object.assign({ email, name, coach: c.id }, h));
      keep();
      return u;
    },
    async login({ email: given, password }) {
      const email = clean(given);
      const miss = slow("in:" + email, 8),
        u = byEmail(email),
        k = await scrypt(String(password || "").slice(0, 200), (u && u.salt) || "no-such-user");
      if (!u || !u.hash || !crypto.timingSafeEqual(k, Buffer.from(u.hash, "hex"))) {
        miss();
        throw say("That email or password isn\u2019t right");
      }
      bad.delete("in:" + email);
      return u;
    },
    /* Google has checked this email. If someone else had signed up with it and never proved it was theirs, their password stops working. */
    google({ sub, email, name }, make) {
      let u = d.users.find((x) => x.google === sub) || byEmail(email);
      if (!u) {
        const c = addCoach(name || email.split("@")[0]);
        make(c, { name: name || "Your name", email: clean(email) });
        u = newUser({
          email: clean(email),
          name: name || "",
          coach: c.id,
          google: sub,
          proved: true,
        });
      } else if (!u.google) {
        if (!u.proved) {
          delete u.hash;
          delete u.salt;
          endAll(u);
        }
        u.google = sub;
        u.proved = true;
      }
      keep();
      return u;
    },
    open(u) {
      const t = token();
      Object.keys(d.sessions).forEach((k) => {
        if (d.sessions[k].until < Date.now()) delete d.sessions[k];
      });
      d.sessions[sha(t)] = {
        user: u.id || "",
        admin: u.admin || undefined,
        until: Date.now() + (u.admin ? 1 : 30) * DAY,
      };
      keep();
      return t;
    },
    who(t) {
      const s = t ? d.sessions[sha(t)] : undefined;
      if (!s || s.until < Date.now() || s.admin) return null;
      return byId(s.user) || null;
    },
    admin(t, pass) {
      const s = t ? d.sessions[sha(t)] : undefined;
      return !!(s && s.admin && s.admin === sha("admin" + pass) && s.until > Date.now());
    },
    adminMark: (pass) => sha("admin" + pass),
    close(t) {
      if (t && d.sessions[sha(t)]) {
        delete d.sessions[sha(t)];
        keep();
      }
    },
    forgot(email) {
      const u = byEmail(email);
      return u ? { user: u, token: link(u, 36e5) } : null;
    },
    async reset({ token: t, password: given }) {
      const k = sha(t || ""),
        r = d.resets[k];
      if (!r || r.until < Date.now()) throw say("That link has expired. Please ask for a new one.");
      const h = await lock(okPass(given)),
        u = byId(r.user);
      if (!u || !d.resets[k]) throw say("That link has expired. Please ask for a new one.");
      delete d.resets[k];
      Object.assign(u, h, { proved: true });
      endAll(u);
      bad.delete("in:" + u.email);
      keep();
      return u;
    },
    /* trusted skips the old password: only for a login that is open to everyone on this computer */
    async changePassword({ id }, { current, password: given }, trusted) {
      const u = byId(id);
      if (!u) throw say("Please log in again");
      if (!trusted) {
        if (!u.hash)
          throw say("You log in with Google. To add a password, use the email link below.");
        const miss = slow("in:" + u.email, 8),
          k = await scrypt(String(current || "").slice(0, 200), u.salt);
        if (!crypto.timingSafeEqual(k, Buffer.from(u.hash, "hex"))) {
          miss();
          throw say("Your current password isn\u2019t right");
        }
      }
      if (given === current) throw say("Choose a password that\u2019s different from the old one");
      const h = await lock(okPass(given)),
        now = byId(id);
      if (!now) throw say("Please log in again");
      Object.assign(now, h);
      endAll(now);
      bad.delete("in:" + now.email);
      keep();
      return now;
    },
    invite(given, id) {
      const email = okEmail(given);
      let u = byEmail(email);
      if (u && u.coach !== id) throw say("That email already belongs to another coach");
      if (!u) u = newUser({ email, name: "", coach: id });
      return link(u, 2 * DAY);
    },
    userOf: (id) => d.users.find((u) => u.coach === id),
  };
  /* every call first picks up changes made to the file by another process */
  return new Proxy(api, {
    get(target, key, receiver) {
      load();
      return Reflect.get(target, key, receiver);
    },
  });
}
