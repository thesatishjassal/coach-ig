/**
 * The connections: Stripe, PayPal, Google (Meet, Calendar, Gmail), Zoom, email, WhatsApp, Make.com.
 * A coach presses Connect and signs in on the brand's own page. They never see a key.
 * Falcoon's own app keys come from .env. What each coach allowed is kept in their secrets.json and never sent to the browser.
 */
import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import tls from "node:tls";
import * as Auto from "@/lib/domain/automation";
import { isExpected, messageOf, say } from "@/lib/domain/errors";

/** A failed call to another company: which one, and the status it answered with. */
export class ServiceError extends Error {
  service;
  status;

  constructor(message, service, status = 0) {
    super(message);
    this.service = service;
    this.status = status;
  }
}
const statusOf = (e) => (e instanceof ServiceError ? e.status : 0);

const MIN = 60000;

export function createIntegrations({ DATA, read, change, env, site, root, id: coachId, demo }) {
  const FILE = path.join(DATA, "secrets.json");
  let keys = {};
  try {
    keys = JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    /* nothing connected yet */
  }
  const keep = () => {
    fs.writeFileSync(FILE + ".tmp", JSON.stringify(keys, null, 2), {
      mode: 0o600,
    });
    fs.renameSync(FILE + ".tmp", FILE);
  };
  const base = (name, live = "") => (env.TEST_API ? env.TEST_API + "/" + name : live); // only for tests

  async function call(what, url, o = {}) {
    let r;
    try {
      r = await fetch(
        url,
        Object.assign({ signal: AbortSignal.timeout(20000), redirect: "error" }, o),
      );
    } catch {
      throw new ServiceError(what + " didn\u2019t answer", what);
    }
    const t = await r.text();
    let j;
    try {
      j = t ? JSON.parse(t) : {};
    } catch {
      j = {};
    }
    if (!r.ok) {
      const m =
        (j.error &&
          (j.error.message || j.error_description || (typeof j.error === "string" && j.error))) ||
        j.message ||
        j.reason ||
        "";
      throw new ServiceError(
        what + " said no" + (m ? ": " + String(m).slice(0, 160) : " (" + r.status + ")"),
        what,
        r.status,
      );
    }
    return j;
  }
  const form = (o) => ({
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(o),
  });
  const js = (method, token, o) => ({
    method,
    headers: Object.assign(
      { Authorization: "Bearer " + token },
      o && { "Content-Type": "application/json" },
    ),
    body: o ? JSON.stringify(o) : undefined,
  });
  const basic = (a, b) => "Basic " + Buffer.from(a + ":" + b).toString("base64");

  /* ---- Stripe ---- */
  /* Falcoon's keys are only ever used together with the coach's own account number, so the money always goes to the coach. */
  const STRIPE = () => env.STRIPE_PUBLISHABLE_KEY && env.STRIPE_SECRET_KEY && env.STRIPE_CLIENT_ID;
  const stripeKeys = () =>
    !keys.stripe
      ? null
      : !keys.stripe.acct
        ? keys.stripe
        : env.STRIPE_PUBLISHABLE_KEY && env.STRIPE_SECRET_KEY && env.STRIPE_CLIENT_ID
          ? {
              pk: env.STRIPE_PUBLISHABLE_KEY,
              sk: env.STRIPE_SECRET_KEY,
              acct: keys.stripe.acct,
            }
          : null;
  const mustStripe = () => {
    const k = stripeKeys();
    if (!k) throw say("Connect Stripe again first");
    return k;
  };
  const stripe = (method, where, f, once, k) =>
    call("Stripe", (env.STRIPE_API || base("stripe", "https://api.stripe.com")) + "/v1/" + where, {
      method,
      body: f ? new URLSearchParams(f) : undefined,
      headers: Object.assign(
        { Authorization: "Bearer " + (k || mustStripe().sk) },
        !k && mustStripe().acct && { "Stripe-Account": mustStripe().acct },
        { "Stripe-Version": "2026-09-30.endive" },
        f && { "Content-Type": "application/x-www-form-urlencoded" },
        once && { "Idempotency-Key": once },
      ),
    });

  /* ---- PayPal ---- */
  let ppToken = {};
  const ppBase = (k) =>
    base("paypal", k.live ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");
  const PAYPAL = () => env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET && env.PAYPAL_PARTNER_ID;
  const ppApp = () => ({
    id: env.PAYPAL_CLIENT_ID || "",
    secret: env.PAYPAL_CLIENT_SECRET || "",
    live: env.PAYPAL_LIVE === "1",
  });
  const paypalKeys = () =>
    !keys.paypal
      ? null
      : !keys.paypal.merchant
        ? keys.paypal
        : PAYPAL()
          ? Object.assign(ppApp(), { merchant: keys.paypal.merchant })
          : null;
  const claim = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  async function paypal(method, where, o, once, given) {
    const k = given || paypalKeys();
    if (!k) throw say("Connect PayPal again first");
    if (ppToken.id !== k.id || (ppToken.until || 0) < Date.now()) {
      const f = form({ grant_type: "client_credentials" });
      f.headers.Authorization = basic(k.id, k.secret);
      const t = await call("PayPal", ppBase(k) + "/v1/oauth2/token", f);
      ppToken = {
        id: k.id,
        v: t.access_token,
        until: Date.now() + (t.expires_in - 120) * 1000,
      };
    }
    if (!where) return;
    const r = js(method, ppToken.v, o || {});
    if (method === "GET") r.body = undefined;
    if (once) r.headers["PayPal-Request-Id"] = once;
    r.headers.Prefer = "return=representation";
    if (env.PAYPAL_BN_CODE) r.headers["PayPal-Partner-Attribution-Id"] = env.PAYPAL_BN_CODE;
    if (k.merchant)
      r.headers["PayPal-Auth-Assertion"] =
        claim({ alg: "none" }) + "." + claim({ iss: k.id, payer_id: k.merchant }) + "."; // acting for this coach
    return call("PayPal", ppBase(k) + where, r);
  }

  /* ---- Google: one sign-in gives Meet links, the calendar and Gmail ---- */
  const GOOGLE = () => env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET;
  let gToken = {};
  const states = {};
  const mark = () => {
    const st = crypto.randomBytes(18).toString("hex");
    Object.keys(states).forEach((k) => {
      if (states[k] < Date.now()) delete states[k];
    });
    states[st] = Date.now() + 15 * MIN;
    return st;
  };
  const fresh = (st) => {
    if (!st || !(states[st] > Date.now()))
      throw say("That sign-in took too long. Please try again.");
    delete states[st];
  };
  const back = (name) => root() + "/connect/" + name + "/back";
  function googleStart() {
    if (!GOOGLE()) throw say("Google sign-in isn\u2019t set up on this server yet");
    const st = mark();
    return (
      base("google-signin", "https://accounts.google.com/o/oauth2/v2/auth") +
      "?" +
      new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID || "",
        redirect_uri: back("google"),
        response_type: "code",
        access_type: "offline",
        prompt: "consent",
        state: st,
        scope:
          "openid email https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/gmail.send",
      })
    );
  }
  async function googleBack(q) {
    fresh(q.get("state"));
    if (q.get("error") || !q.get("code")) throw say("Google wasn\u2019t connected");
    const t = await call(
      "Google",
      base("google-token", "https://oauth2.googleapis.com/token"),
      form({
        code: q.get("code") || "",
        client_id: env.GOOGLE_CLIENT_ID || "",
        client_secret: env.GOOGLE_CLIENT_SECRET || "",
        redirect_uri: back("google"),
        grant_type: "authorization_code",
      }),
    );
    const got = String(t.scope || "");
    if (!t.refresh_token || !/calendar\.events/.test(got) || !/gmail\.send/.test(got))
      throw say(
        "Please tick both boxes on Google\u2019s page, calendar and email, then try again.",
      );
    const who = JSON.parse(
      Buffer.from(String(t.id_token).split(".")[1], "base64url").toString(),
    ).email;
    keys.google = { refresh: t.refresh_token, email: who };
    keep();
    gToken = {};
    change("event.linked", { name: "google", on: true, note: who });
  }
  async function google() {
    if ((gToken.until || 0) > Date.now()) return gToken.v;
    if (!keys.google) throw new Error("Google isn\u2019t connected");
    try {
      const t = await call(
        "Google",
        base("google-token", "https://oauth2.googleapis.com/token"),
        form({
          client_id: env.GOOGLE_CLIENT_ID || "",
          client_secret: env.GOOGLE_CLIENT_SECRET || "",
          refresh_token: keys.google.refresh,
          grant_type: "refresh_token",
        }),
      );
      gToken = {
        v: t.access_token,
        until: Date.now() + (t.expires_in - 120) * 1000,
      };
      return gToken.v;
    } catch (e) {
      if ([400, 401].includes(statusOf(e))) change("event.linked", { name: "google", on: false });
      throw e;
    } // signed out at Google: show it as not connected
  }
  const CAL = () =>
    base("google", "https://www.googleapis.com") + "/calendar/v3/calendars/primary/events";
  const when = (b) => ({
    start: { dateTime: b.start },
    end: {
      dateTime: new Date(Date.parse(b.start) + b.minutes * MIN).toISOString(),
    },
  });

  /* ---- Zoom ---- */
  let zToken = {},
    zWait = null;
  const ZOOM = () => env.ZOOM_CLIENT_ID && env.ZOOM_CLIENT_SECRET;
  const zoomAsk = (f) => {
    const r = form(f);
    r.headers.Authorization = basic(env.ZOOM_CLIENT_ID, env.ZOOM_CLIENT_SECRET);
    return call("Zoom", base("zoom", "https://zoom.us") + "/oauth/token", r);
  };
  /* Zoom gives a new refresh token every time, so only one refresh runs at once and the new one is saved straight away */
  const zoomFresh = () =>
    zWait ||
    (zWait = (async () => {
      const z = keys.zoom;
      if (!z?.refresh) throw new Error("Zoom isn\u2019t connected");
      try {
        const t = await zoomAsk({
          grant_type: "refresh_token",
          refresh_token: z.refresh,
        });
        if (t.refresh_token) {
          z.refresh = t.refresh_token;
          keep();
        }
        zToken = {
          id: "login",
          v: t.access_token,
          until: Date.now() + (t.expires_in - 120) * 1000,
        };
      } catch (e) {
        if ([400, 401].includes(statusOf(e))) change("event.linked", { name: "zoom", on: false });
        throw e;
      }
    })().finally(() => {
      zWait = null;
    }));
  async function zoom(method, where, o, given) {
    const k = given || keys.zoom;
    if (!k) throw new Error("Zoom isn\u2019t connected");
    if (k.refresh) {
      if (!((zToken.until || 0) > Date.now())) await zoomFresh();
      return call(
        "Zoom",
        base("zoom", "https://api.zoom.us") + "/v2" + where,
        js(method, zToken.v, o),
      );
    }
    if (zToken.id !== k.id || !((zToken.until || 0) > Date.now())) {
      const f = form({
        grant_type: "account_credentials",
        account_id: k.account || "",
      });
      f.headers.Authorization = basic(k.id, k.secret);
      const t = await call("Zoom", base("zoom", "https://zoom.us") + "/oauth/token", f);
      zToken = {
        id: k.id,
        v: t.access_token,
        until: Date.now() + (t.expires_in - 120) * 1000,
      };
    }
    return (
      where &&
      call("Zoom", base("zoom", "https://api.zoom.us") + "/v2" + where, js(method, zToken.v, o))
    );
  }

  /* ---- a private link for every booking, kept in step when it moves or is cancelled ---- */
  const busy = {};
  function meeting(id) {
    return (
      busy[id] ||
      (busy[id] = sync(id).finally(() => {
        delete busy[id];
      }))
    );
  }
  async function sync(id) {
    const s = read(),
      a = s.auto,
      b = s.bookings.find((x) => x.id === id),
      c = b && s.clients.find((x) => x.id === b.clientId);
    if (!b || !c) return;
    const by = b.meet ? b.meet.by : Auto.meetByFor(s, b);
    if (!by || !keys[by]) return;
    const gone = (e) => {
      if (![404, 410].includes(statusOf(e))) throw e;
    };
    if (b.meet) {
      if (b.meet.gone) return;
      if (b.status === "cancelled") {
        if (by === "google")
          await call(
            "Google",
            CAL() + "/" + b.meet.id + "?sendUpdates=none",
            js("DELETE", await google()),
          ).catch(gone);
        else await zoom("DELETE", "/meetings/" + b.meet.id).catch(gone);
        change("event.meet", {
          id,
          link: "",
          meet: Object.assign({}, b.meet, { gone: true }),
        });
        return;
      }
      if (b.meet.start !== b.start) {
        if (by === "google")
          await call(
            "Google",
            CAL() + "/" + b.meet.id + "?sendUpdates=none",
            js("PATCH", await google(), when(b)),
          );
        else
          await zoom("PATCH", "/meetings/" + b.meet.id, {
            start_time: b.start.replace(/\.\d+Z/, "Z"),
            duration: b.minutes,
          });
        change("event.meet", {
          id,
          meet: Object.assign({}, b.meet, { start: b.start }),
        });
      }
      return;
    }
    if (
      b.link ||
      b.status !== "booked" ||
      Date.parse(b.start) < Date.now() ||
      !Auto.rule(a, "meet").on
    )
      return;
    let link = "",
      mid = "";
    if (by === "google") {
      const t = await google(),
        own =
          "falcoon" +
          crypto
            .createHash("sha256")
            .update(b.id + b.createdAt)
            .digest("hex")
            .slice(0, 24); // same id every time, so a retry never makes two
      let ev;
      try {
        ev = await call(
          "Google",
          CAL() + "?conferenceDataVersion=1&sendUpdates=none",
          js(
            "POST",
            t,
            Object.assign(
              {
                id: own,
                summary: b.service + " with " + c.name,
                attendees: c.email ? [{ email: c.email }] : [],
                conferenceData: {
                  createRequest: {
                    requestId: own,
                    conferenceSolutionKey: { type: "hangoutsMeet" },
                  },
                },
              },
              when(b),
            ),
          ),
        );
      } catch (e) {
        if (statusOf(e) !== 409) throw e;
        ev = await call("Google", CAL() + "/" + own, js("GET", t));
      }
      const find = (x) =>
        x.hangoutLink ||
        (
          ((x.conferenceData && x.conferenceData.entryPoints) || []).find(
            (p) => p.entryPointType === "video",
          ) || {}
        ).uri;
      for (let i = 0; i < 4 && !find(ev); i++) {
        await new Promise((r) => setTimeout(r, 700));
        ev = await call("Google", CAL() + "/" + own, js("GET", t));
      }
      link = find(ev) || "";
      mid = own;
    } else {
      const m = await zoom("POST", "/users/me/meetings", {
        topic: b.service + " with " + s.account.name,
        type: 2,
        start_time: b.start.replace(/\.\d+Z/, "Z"),
        duration: b.minutes,
        timezone: s.account.timezone,
        settings: { waiting_room: true },
      });
      link = m.join_url;
      mid = String(m.id);
    }
    if (!/^https:\/\//.test(link)) throw new Error("No meeting link came back");
    change("event.meet", { id, link, meet: { by, id: mid, start: b.start } });
  }

  /* ---- email ---- */
  const one = (v) => String(v).replace(/[\r\n]+/g, " "),
    word = (v) =>
      /^[\x20-\x7e]*$/.test(v) ? v : "=?UTF-8?B?" + Buffer.from(v).toString("base64") + "?=";
  const person = (n, m) => (/^[\w .'-]+$/.test(n) ? '"' + n + '"' : word(one(n))) + " <" + m + ">";
  const b64 = (v) => Buffer.from(v).toString("base64").replace(/.{76}/g, "$&\r\n");
  function mime(m, from, reply = "") {
    const x = "x" + crypto.randomBytes(12).toString("hex"),
      y = "y" + x,
      part = (t, v) =>
        "Content-Type: " + t + "\r\nContent-Transfer-Encoding: base64\r\n\r\n" + b64(v) + "\r\n";
    return (
      ["From: " + from]
        .concat(reply ? ["Reply-To: " + reply] : [], [
          "To: " + person(m.toName || "", m.to),
          "Subject: " + word(one(m.subject)),
          "Date: " + new Date().toUTCString().replace("GMT", "+0000"),
          "Message-ID: <" +
            crypto.randomBytes(14).toString("hex") +
            "@" +
            from.replace(/.*@|>.*/g, "") +
            ">",
          "MIME-Version: 1.0",
          'Content-Type: multipart/mixed; boundary="' + x + '"',
          "",
          "--" + x,
          'Content-Type: multipart/alternative; boundary="' + y + '"',
          "",
          "--" + y,
        ])
        .join("\r\n") +
      "\r\n" +
      part("text/plain; charset=utf-8", m.text) +
      "--" +
      y +
      "\r\n" +
      part("text/html; charset=utf-8", m.html) +
      "--" +
      y +
      "--\r\n" +
      (m.ics
        ? "--" +
          x +
          '\r\nContent-Disposition: attachment; filename="session.ics"\r\n' +
          part('text/calendar; charset=utf-8; name="session.ics"', m.ics)
        : "") +
      "--" +
      x +
      "--\r\n"
    );
  }
  function smtp(k, to = "", raw = "") {
    return new Promise((ok, no) => {
      const at = env.TEST_SMTP ? +env.TEST_SMTP : 465,
        c = tls.connect({ host: k.host, port: at, servername: k.host });
      let buf = "",
        wait = null,
        over = false;
      const end = (e) => {
          if (over) return;
          over = true;
          clearTimeout(t);
          c.destroy();
          if (e) no(e);
          else ok();
        },
        t = setTimeout(
          () => end(new ServiceError("The email account didn\u2019t answer", "Email")),
          20000,
        );
      c.setEncoding("utf8");
      c.on("error", () => end(new ServiceError("Couldn\u2019t reach " + k.host, "Email")));
      c.on("close", () =>
        end(new ServiceError("The email account closed the connection", "Email")),
      );
      c.on("data", (d) => {
        buf += d;
        const m = /(?:^|\r\n)(\d{3}) [^\r\n]*\r\n$/.exec(buf);
        if (m && wait) {
          const w = wait;
          wait = null;
          buf = "";
          w(+m[1]);
        }
      });
      const ask = (line, want, why) =>
        new Promise((r) => {
          wait = r;
          if (line != null) c.write(line + "\r\n");
        }).then((code) => {
          if (!want.includes(code))
            throw new ServiceError(
              why || "The email account refused (" + code + ")",
              "Email",
              code,
            );
        });
      (async () => {
        await ask(null, [220]);
        await ask("EHLO falcoon", [250]);
        await ask(
          "AUTH PLAIN " + Buffer.from("\0" + k.user + "\0" + k.pass).toString("base64"),
          [235],
          "That email or app password isn\u2019t right",
        );
        if (to) {
          await ask("MAIL FROM:<" + (k.from || k.user) + ">", [250]);
          await ask("RCPT TO:<" + to + ">", [250, 251], "That address was refused");
          await ask("DATA", [354]);
          await ask(raw.replace(/\r\n\./g, "\r\n..") + "\r\n.", [250]);
        }
        c.write("QUIT\r\n");
        end();
      })().catch(end);
    });
  }
  const MAIL = () =>
    !!env.MAIL_USER &&
    !!env.MAIL_PASS && {
      host: env.MAIL_HOST || "smtp.gmail.com",
      user: env.MAIL_USER,
      pass: env.MAIL_PASS,
      from: env.MAIL_FROM || env.MAIL_USER,
    };
  const plain = (v) => String(v).replace(/[&<>]/g, (c) => "&#" + c.charCodeAt(0) + ";");
  async function falcoonMail(to, subject, text) {
    const k = MAIL();
    if (!k) throw new Error("MAIL_USER and MAIL_PASS aren\u2019t set");
    return smtp(
      k,
      to,
      mime(
        {
          to,
          subject,
          text,
          html:
            '<p style="font:16px/1.5 Arial,sans-serif;white-space:pre-line">' +
            plain(text).replace(/https?:\/\/\S+/g, (u) => '<a href="' + u + '">' + u + "</a>") +
            "</p>",
        },
        person("Falcoon", k.from),
      ),
    );
  }
  async function send(m) {
    const s = read(),
      by = Auto.mailBy(s.auto),
      name = s.account.business || s.account.name;
    if (!/^[^\s<>,;]+@[^\s<>,;]+$/.test(m.to))
      throw new ServiceError("That email address isn\u2019t valid", "", 550);
    if (by === "google" && keys.google)
      return void (await call(
        "Gmail",
        base("gmail", "https://gmail.googleapis.com") + "/gmail/v1/users/me/messages/send",
        js("POST", await google(), {
          raw: Buffer.from(mime(m, person(name, keys.google.email))).toString("base64url"),
        }),
      ));
    if (by === "mail" && keys.mail && keys.mail.falcoon) {
      const k = MAIL();
      if (!k) throw new Error("Falcoon\u2019s email isn\u2019t set up");
      const to = s.account.email;
      return smtp(
        k,
        m.to,
        mime(m, person(name, k.from), /^[^\s<>,;]+@[^\s<>,;]+$/.test(to) ? person(name, to) : ""),
      );
    }
    if (by === "mail" && keys.mail)
      return smtp(keys.mail, m.to, mime(m, person(name, keys.mail.user)));
    throw new Error("No email account is connected");
  }
  /* ---- WhatsApp Business: only messages Meta has approved, only to people who ticked the box ---- */
  const WHATSAPP = () =>
    !!env.WHATSAPP_PHONE_ID &&
    !!env.WHATSAPP_ACCOUNT_ID &&
    !!env.WHATSAPP_TOKEN && {
      phone: env.WHATSAPP_PHONE_ID,
      waba: env.WHATSAPP_ACCOUNT_ID,
      token: env.WHATSAPP_TOKEN,
    };
  const wa = () => {
    const k =
      keys.whatsapp && keys.whatsapp.falcoon
        ? Object.assign({}, WHATSAPP(), {
            number: "Sent from Falcoon\u2019s number",
          })
        : keys.whatsapp;
    if (!k || !k.token) throw new Error("WhatsApp isn\u2019t set up");
    return k;
  };
  const graph = (method, where, o, k) =>
    call(
      "WhatsApp",
      base("graph", "https://graph.facebook.com") + "/v26.0/" + where,
      js(method, (k || wa()).token, o),
    );
  const names = Object.values(Auto.WA).map((w) => w.name);
  async function approved(k) {
    const r = await graph(
      "GET",
      (k || wa()).waba + "/message_templates?fields=name,status,language&limit=100",
      null,
      k,
    );
    const l = (r.data || []).filter((t) => names.includes(t.name) && t.language === "en_GB");
    return {
      have: l.map((t) => t.name),
      ok: names.every((n) => l.some((t) => t.name === n && t.status === "APPROVED")),
      no: l.some((t) => t.status === "REJECTED"),
    };
  }
  const waNote = (r, num = "") =>
    r.ok
      ? num
      : r.no
        ? "Meta turned down a message. Check WhatsApp Manager."
        : "Waiting for Meta to approve your messages";
  let waNext = 0;
  async function waCheck(s) {
    // until Meta says yes, look every 10 minutes
    const l = s.auto.links.whatsapp;
    if (!l || !l.on || !l.wait || !keys.whatsapp || Date.now() < waNext) return;
    waNext = Date.now() + 10 * MIN;
    const r = await approved();
    if (r.ok || waNote(r) !== l.note)
      change("event.linked", {
        name: "whatsapp",
        on: true,
        wait: !r.ok,
        note: waNote(r, wa().number),
      });
  }
  const sendWa = (m) =>
    graph("POST", wa().phone + "/messages", {
      messaging_product: "whatsapp",
      to: m.to,
      type: "template",
      template: {
        name: m.name,
        language: { code: "en_GB" },
        components: [
          {
            type: "body",
            parameters: m.params.map((text) => ({ type: "text", text })),
          },
        ],
      },
    });
  const make = (o) =>
    call("Make.com", env.TEST_API ? base("make") : keys.make?.url || "", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(o),
    });

  /* ---- connect and disconnect, each checked with a real call before it's saved ---- */
  const need = (x, re, m) => {
    const v = String(x || "").trim();
    if (!re.test(v)) throw say(m);
    return v;
  };
  const link = {
    async stripe(f) {
      const pk = need(f.pk, /^pk_(test|live)_\w+$/, "The publishable key starts with pk_"),
        sk = need(f.sk, /^(sk|rk)_(test|live)_\w+$/, "The secret key starts with sk_");
      if (pk.split("_")[1] !== sk.split("_")[1])
        throw say("One key is for testing and the other is live. Use two of the same kind.");
      await stripe("GET", "balance", null, null, sk);
      const k = { pk, sk };
      if (/^https:/.test(site())) {
        const h = await stripe(
          "POST",
          "webhook_endpoints",
          {
            url: site() + "/api/stripe",
            "enabled_events[]": "payment_intent.succeeded",
          },
          null,
          sk,
        ).catch(() => null);
        if (h) {
          k.wh = h.secret;
          k.hook = h.id;
        }
        await stripe(
          "POST",
          "payment_method_domains",
          { domain_name: new URL(site()).hostname },
          null,
          sk,
        ).catch(() => {});
      } // lets Apple Pay and Google Pay show
      keys.stripe = k;
      return {
        note: sk.includes("_test_") ? "Test mode. No real money moves." : "Live",
        pub: pk,
        test: sk.includes("_test_"),
      };
    },
    async paypal(f) {
      const k = {
        id: need(f.id, /^[\w-]{20,}$/, "Check the client ID"),
        secret: need(f.secret, /^[\w-]{20,}$/, "Check the secret"),
        live: f.live === true,
      };
      ppToken = {};
      await paypal("GET", "", null, null, k);
      keys.paypal = k;
      return {
        note: k.live ? "Live" : "Sandbox. No real money moves.",
        pub: k.id,
        test: !k.live,
      };
    },
    async zoom(f) {
      const k = {
        account: need(f.account, /^[\w-]{6,}$/, "Check the account ID"),
        id: need(f.id, /^[\w-]{6,}$/, "Check the client ID"),
        secret: need(f.secret, /^[\w-]{6,}$/, "Check the client secret"),
      };
      zToken = {};
      await zoom("GET", "", null, k);
      keys.zoom = k;
      return { note: "New link for every booking" };
    },
    async mail(f) {
      const user = need(f.user, /^[^\s<>]+@[^\s<>]+\.[^\s<>]+$/, "Check the email address"),
        host = need(
          f.host || "smtp.gmail.com",
          env.TEST_SMTP ? /./ : /^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}$/i,
          "Check the mail server",
        ),
        k = {
          user,
          host,
          pass: need(f.pass, /\S/, "Add the app password").replace(
            /^(\w{4}) (\w{4}) (\w{4}) (\w{4})$/,
            "$1$2$3$4",
          ),
        };
      await smtp(k);
      keys.mail = k;
      return { note: user };
    },
    async whatsapp(f) {
      const k = {
        phone: need(
          f.phone,
          /^\d{6,20}$/,
          "The phone number ID is all numbers. It isn\u2019t your phone number.",
        ),
        waba: need(f.waba, /^\d{6,20}$/, "The WhatsApp Business account ID is all numbers"),
        token: need(f.token, /^\S{20,}$/, "Paste the access token"),
        number: "",
      };
      const n = await graph("GET", k.phone + "?fields=display_phone_number", null, k);
      k.number = n.display_phone_number || "Connected";
      return waStart(k, k);
    },
    /* one tap: Falcoon's email and WhatsApp number do the sending, and replies go to the coach */
    async falcoonMail() {
      if (!MAIL()) throw say(NOT);
      keys.mail = { falcoon: true };
      return { note: "Sent by Falcoon. Replies come to you." };
    },
    async falcoonWhatsapp() {
      const k = WHATSAPP();
      if (!k) throw say(NOT);
      k.number = "Sent from Falcoon\u2019s number";
      return waStart(k, { falcoon: true });
    },
    async make(f) {
      const url = need(f.url, /^https:\/\/\S+$/, "Paste the webhook address from Make.com"),
        h = new URL(url).hostname;
      if (!/(^|\.)(make\.com|zapier\.com)$/.test(h))
        throw say("That isn\u2019t a Make.com or Zapier webhook address");
      const old = keys.make;
      keys.make = { url };
      try {
        await make({ event: "test", message: "Falcoon is connected" });
      } catch (e) {
        keys.make = old;
        throw e;
      }
      return { note: h };
    },
  };
  async function waStart(k, saved) {
    const had = (await approved(k)).have;
    for (const w of Object.values(Auto.WA))
      if (!had.includes(w.name))
        await graph(
          "POST",
          k.waba + "/message_templates",
          {
            name: w.name,
            language: "en_GB",
            category: "UTILITY",
            components: [{ type: "BODY", text: w.text, example: { body_text: [w.eg] } }],
          },
          k,
        );
    const r = await approved(k);
    keys.whatsapp = saved;
    waNext = 0;
    return { note: waNote(r, k.number), wait: !r.ok };
  }

  /* ---- Connect buttons: off to the brand's own sign-in page, and back ---- */
  const NOT = "Falcoon is still setting this one up. Please try again soon.";
  const READY = {
    stripe: STRIPE,
    paypal: PAYPAL,
    google: GOOGLE,
    zoom: ZOOM,
    mail: MAIL,
    whatsapp: WHATSAPP,
  };
  const ready = () => Object.fromEntries(Object.keys(READY).map((k) => [k, !!READY[k]()]));
  const start = {
    google: async () => googleStart(),
    stripe: async () =>
      base("stripe-signin", "https://connect.stripe.com/oauth/authorize") +
      "?" +
      new URLSearchParams({
        response_type: "code",
        client_id: env.STRIPE_CLIENT_ID || "",
        scope: "read_write",
        state: mark(),
        redirect_uri: back("stripe"),
        "stripe_user[email]": read().account.email || "",
      }),
    zoom: async () =>
      base("zoom-signin", "https://zoom.us/oauth/authorize") +
      "?" +
      new URLSearchParams({
        response_type: "code",
        client_id: env.ZOOM_CLIENT_ID || "",
        redirect_uri: back("zoom"),
        state: mark(),
      }),
    paypal: async () => {
      const st = coachId + "-" + mark(),
        r = await paypal(
          "POST",
          "/v2/customer/partner-referrals",
          {
            tracking_id: st,
            partner_config_override: { return_url: back("paypal") },
            products: ["EXPRESS_CHECKOUT"],
            legal_consents: [{ type: "SHARE_DATA_CONSENT", granted: true }],
            operations: [
              {
                operation: "API_INTEGRATION",
                api_integration_preference: {
                  rest_api_integration: {
                    integration_method: "PAYPAL",
                    integration_type: "THIRD_PARTY",
                    third_party_details: { features: ["PAYMENT", "REFUND"] },
                  },
                },
              },
            ],
          },
          null,
          ppApp(),
        );
      const go = (r.links || []).find((l) => l.rel === "action_url");
      if (!go) throw new Error("PayPal sent no sign-in link");
      return go.href;
    },
  };
  const finish = {
    google: googleBack,
    async stripe(q) {
      fresh(q.get("state"));
      if (!q.get("code")) throw say("Stripe wasn\u2019t connected");
      const f = form({
        grant_type: "authorization_code",
        code: q.get("code") || "",
      });
      f.headers.Authorization = basic(env.STRIPE_SECRET_KEY, "");
      const t = await call(
        "Stripe",
        base("stripe-login", "https://connect.stripe.com") + "/oauth/token",
        f,
      );
      if (!/^acct_\w+$/.test(t.stripe_user_id || "")) throw new Error("Stripe sent no account");
      keys.stripe = { acct: t.stripe_user_id };
      keep();
      if (/^https:/.test(root()))
        await stripe("POST", "payment_method_domains", {
          domain_name: new URL(root()).hostname,
        }).catch(() => {}); // lets Apple Pay and Google Pay show
      const test = !!env.STRIPE_SECRET_KEY?.includes("_test_");
      change("event.linked", {
        name: "stripe",
        on: true,
        note: test ? "Test mode. No real money moves." : "Live",
        pub: env.STRIPE_PUBLISHABLE_KEY,
        test,
      });
    },
    async zoom(q) {
      fresh(q.get("state"));
      if (!q.get("code")) throw say("Zoom wasn\u2019t connected");
      const t = await zoomAsk({
        grant_type: "authorization_code",
        code: q.get("code") || "",
        redirect_uri: back("zoom"),
      });
      if (!t.refresh_token) throw new Error("Zoom sent no sign-in");
      keys.zoom = { refresh: t.refresh_token };
      keep();
      zToken = {
        id: "login",
        v: t.access_token,
        until: Date.now() + (t.expires_in - 120) * 1000,
      };
      change("event.linked", {
        name: "zoom",
        on: true,
        note: "New link for every booking",
      });
    },
    async paypal(q) {
      const st = q.get("merchantId") || "",
        m = q.get("merchantIdInPayPal") || "";
      if (!st.startsWith(coachId + "-")) throw say("PayPal wasn\u2019t connected");
      fresh(st.slice(coachId.length + 1));
      if (!/^[A-Z0-9]{8,20}$/.test(m)) throw say("PayPal wasn\u2019t connected");
      const a = await paypal(
        "GET",
        "/v1/customer/partners/" + env.PAYPAL_PARTNER_ID + "/merchant-integrations/" + m,
        null,
        null,
        ppApp(),
      ); // ask PayPal, don't trust the address bar
      if (a.tracking_id !== st) throw say("PayPal wasn\u2019t connected. Please try again.");
      if (!a.primary_email_confirmed)
        throw say(
          "PayPal needs you to confirm your email first. Open the email from PayPal, then press Connect again.",
        );
      if (!a.payments_receivable)
        throw say(
          "PayPal can\u2019t take payments for this account yet. Log in to PayPal to see what it needs, then press Connect again.",
        );
      if (!(a.oauth_integrations || []).some((i) => (i.oauth_third_party || []).length))
        throw say(
          "PayPal wasn\u2019t given permission. Please press Connect again and agree at the end.",
        );
      const k = ppApp();
      keys.paypal = { merchant: m };
      keep();
      change("event.linked", {
        name: "paypal",
        on: true,
        note: k.live ? "Live" : "Sandbox. No real money moves.",
        pub: k.id,
        test: !k.live,
      });
    },
  };
  const has = (o, n) => Object.prototype.hasOwnProperty.call(o, n);
  async function signIn(name) {
    if (!has(start, name)) throw say("Unknown connection");
    if (!READY[name]()) throw say(NOT);
    return start[name]();
  }
  async function signedIn(name, q) {
    if (!has(finish, name)) throw say("Unknown connection");
    await finish[name](q);
    if (keys.practice) {
      delete keys.practice[name];
      keep();
    }
  }
  /* FALCOON_DEMO=1: shows how it looks when connected. Nothing is really connected and nothing is sent. */
  function practice(name) {
    if (!demo || !has(READY, name)) throw say("Unknown connection");
    (keys.practice = keys.practice || {})[name] = true;
    keep();
    change("event.linked", {
      name,
      on: true,
      note: "Practice only. Nothing is really connected.",
    });
  }
  async function connect(name, f) {
    if (!Object.prototype.hasOwnProperty.call(link, name)) throw say("Unknown connection");
    let r;
    const how = f && f.falcoon ? { mail: "falcoonMail", whatsapp: "falcoonWhatsapp" }[name] : name;
    if (!how || /^falcoon/.test(name)) throw say("Unknown connection");
    try {
      r = await link[how](f || {});
    } catch (e) {
      throw isExpected(e) ? e : say(messageOf(e) + ". Nothing was saved.");
    }
    keep();
    change("event.linked", Object.assign({ name, on: true }, r));
  }
  async function disconnect(given) {
    const name = Auto.LINKS.find((x) => x === given);
    if (!name) throw say("Unknown connection");
    if (name === "stripe" && keys.stripe && keys.stripe.hook)
      await stripe("DELETE", "webhook_endpoints/" + keys.stripe.hook).catch(() => {});
    if (name === "stripe" && keys.stripe && keys.stripe.acct && STRIPE()) {
      const f = form({
        client_id: env.STRIPE_CLIENT_ID || "",
        stripe_user_id: keys.stripe.acct,
      });
      f.headers.Authorization = basic(env.STRIPE_SECRET_KEY, "");
      await call(
        "Stripe",
        base("stripe-login", "https://connect.stripe.com") + "/oauth/deauthorize",
        f,
      ).catch(() => {});
    }
    if (name === "google" && keys.google)
      await call(
        "Google",
        base("google-revoke", "https://oauth2.googleapis.com/revoke"),
        form({ token: keys.google.refresh }),
      ).catch(() => {});
    delete keys[name];
    if (keys.practice) delete keys.practice[name];
    keep();
    gToken = {};
    zToken = {};
    change("event.linked", { name, on: false });
  }

  /* ---- the engine: looks every 30 seconds, and straight after a booking ---- */
  let running = false,
    again = false;
  async function tick() {
    if (keys.practice && Object.keys(keys.practice).length) return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    try {
      do {
        again = false;
        const s = read();
        const now = Date.now();
        s.auto.log
          .filter((l) => l.status === "sending" && Date.parse(l.at) < now - 5 * MIN)
          .forEach((l) =>
            change("event.log", {
              key: l.key,
              status: "failed",
              tries: 9,
              error: "Stopped halfway, so it may have arrived",
            }),
          );
        for (const b of s.bookings)
          if (
            Date.parse(b.start) > now - 864e5 &&
            (b.meet
              ? !b.meet.gone && (b.status === "cancelled" || b.meet.start !== b.start)
              : b.status === "booked" &&
                !b.link &&
                Auto.meetByFor(s, b) &&
                Auto.rule(s.auto, "meet").on &&
                Date.parse(b.start) > now)
          )
            await meeting(b.id).catch((e) => console.error("Meeting:", messageOf(e)));
        await waCheck(read()).catch((e) => console.error(messageOf(e)));
        for (const j of Auto.due(read(), Date.now())) await deliver(j);
        for (const l of read().auto.log.filter(
          (l) =>
            l.status === "failed" &&
            l.tries < 4 &&
            Date.parse(l.at) < now - [0, 1, 10, 60][l.tries] * MIN,
        ))
          await deliver(l);
      } while (again);
    } catch (e) {
      console.error("Automation:", e);
    } finally {
      running = false;
    }
  }
  async function deliver(j) {
    let s = read();
    const b = s.bookings.find((x) => x.id === j.bookingId);
    if (!b) return;
    if (j.kind === "thanks" && !b.reviewKey) {
      change("reviewLink", { id: b.id });
      s = read();
    }
    const w = j.kind.startsWith("wa:") && b.wa ? Auto.whatsapp(s, j) : null;
    if (j.kind.startsWith("wa:") && !w) return;
    const m = j.kind === "make" || w ? null : Auto.mail(s, j, site()),
      tries = (j.tries || 0) + 1,
      log = (o) =>
        change(
          "event.log",
          Object.assign(
            {
              key: j.key,
              kind: j.kind,
              event: j.event,
              bookingId: j.bookingId,
              clientId: j.clientId,
              tries,
            },
            o,
          ),
        );
    log({ status: "sending", error: "" });
    try {
      if (w) await sendWa(w);
      else if (m) await send(m);
      else await make(Auto.event(s, j, site()));
      log({ status: "sent", error: "" });
    } catch (e) {
      log({
        status: "failed",
        error: messageOf(e),
        tries:
          e instanceof ServiceError && e.status >= 500 && e.status < 600 && e.service === "Email"
            ? 9
            : tries,
      });
    }
  }
  async function retry(key) {
    const l = read().auto.log.find((x) => x.key === key);
    if (!l || l.status !== "failed") throw say("There\u2019s nothing to send again");
    await deliver(Object.assign({}, l, { tries: 0 }));
  }

  return {
    stripeKeys,
    stripe,
    paypal,
    paypalKeys,
    keys: () => keys,
    signIn,
    signedIn,
    practice,
    ready,
    falcoonMail,
    connect,
    disconnect,
    meeting,
    tick,
    retry,
    /** The coach took their permission away on the other company's side. */
    gone: (name) => {
      delete keys[name];
      keep();
      change("event.linked", { name, on: false });
    },
  };
}
