/** Setup and connections save straight into the coach's files. */
import "server-only";
import * as Store from "@/lib/domain/booking";
import { say } from "@/lib/domain/errors";
import { kindOf } from "@/lib/domain/niches";
import * as Types from "@/lib/domain/page-content";
import { tagsOf } from "@/lib/domain/session-tags";
import { ACCOUNT_LINKS } from "@/lib/account";
import { DEMO } from "./config";
import { getRuntime } from "./runtime";

const isPhoto = (value) =>
  typeof value === "string" &&
  value.length < 3e6 &&
  /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(value);

/** One line of text, without control characters. */
export const oneLine = (value, max) =>
  String(value ?? "")
    .replace(/[\u0000-\u001f]+/g, " ")
    .trim()
    .slice(0, max);

const actions = {
  photo(state, payload) {
    if (payload.data !== "" && !isPhoto(payload.data)) throw say("Choose a JPG or PNG photo");
    if (payload.slot === "me") {
      state.page.photo = payload.data;
      return;
    }
    const service = Store.byId(state.services, payload.slot);
    if (!service) throw say("That session isn’t there any more");
    service.image = payload.data;
  },
  work(state, payload) {
    const kind = kindOf(payload.type);
    if (!kind) throw say("Choose what you do");
    if (!kind.roles.includes(payload.role)) throw say("Choose which fits best");
    /* starter wording for this work, never over a finished page */
    if (state.page.type !== payload.type && !state.page.published) {
      const { photo, place } = state.page;
      state.page = { ...Types.blank(payload.type), photo: photo || "", place: place || "" };
    }
    state.page.role = payload.role;
  },
  about(state, payload) {
    const name = oneLine(payload.name, 80);
    if (name.length < 2) throw say("Add your name");
    Object.assign(state.account, { name, business: oneLine(payload.business, 80) });
    state.page.place = oneLine(payload.place, 80);
  },
  session(state, payload) {
    const service = state.services[0];
    const name = oneLine(payload.name, 60);
    const minutes = Math.round(+payload.minutes);
    const price = Math.round(+payload.price * 100) / 100;
    if (name.length < 2) throw say("Give the session a name");
    if (!(minutes >= 10 && minutes <= 240)) throw say("Choose how long it is");
    if (!(price >= 0 && price <= 5000)) throw say("Check the price");
    const { format } = tagsOf(payload);
    const includes = (service.includes || []).map((line) =>
      line
        .replace(/^\d+ minutes/, `${minutes} minutes`)
        .replace(/one to one|as a group/, format === "group" ? "as a group" : "one to one"),
    );
    Object.assign(service, { includes, name, minutes, price, format, on: true });
  },
  paylink(state, payload) {
    const url = oneLine(payload.url, 300);
    if (url && !/^https:\/\/[^\s"'<>]+$/.test(url))
      throw say("Paste the full link, starting with https://");
    state.account.paymentLink = url;
  },
  /** It opens to visitors when Falcoon puts the coach live. */
  finish(state) {
    state.page.published = true;
  },
};

export function saveAccount(coach, payload) {
  if (!Object.hasOwn(actions, payload.do)) throw say("Unknown action");
  const old = coach.read();
  const next = structuredClone(old);
  actions[payload.do](next, payload);
  coach.write(old, next);
}

/** Where a coach lands after connecting an account: what happened, and to which connection. */
export function afterConnecting(coach, name, problem = "") {
  const query = new URLSearchParams(problem ? { problem, from: name } : { connected: name });
  return `/${coach.slug}/${coach.look().page.published ? "connect" : "setup"}?${query}`;
}

/** What the setup and connections screens show. */
export function accountView({ coach }) {
  const state = coach.look();
  const links = Object.fromEntries(
    ACCOUNT_LINKS.map((name) => {
      const link = state.auto.links[name];
      return [name, { on: !!link?.on, wait: !!link?.wait, note: link?.note || "" }];
    }),
  );
  return {
    slug: coach.slug,
    name: state.account.name,
    business: state.account.business,
    paymentLink: state.account.paymentLink,
    page: {
      type: state.page.type || "",
      role: state.page.role || "",
      place: state.page.place || "",
      photo: state.page.photo || "",
      published: !!state.page.published,
    },
    services: state.services.map((service) => ({
      id: service.id,
      name: service.name,
      minutes: service.minutes,
      price: service.price,
      format: tagsOf(service).format,
      image: service.image || "",
    })),
    links,
    ready: coach.integrations.ready(),
    status: getRuntime().statusOf(coach),
    address: `${coach.site}/page`,
    demo: DEMO,
  };
}
