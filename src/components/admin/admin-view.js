/** Everything the admin screens work out from the coaches' records. */
import * as Admin from "@/lib/domain/admin";
import * as Store from "@/lib/domain/booking";
import * as Types from "@/lib/domain/page-content";
import { addMonths, periodBars, periodRange } from "@/lib/periods";
import { formatDay, formatMoney } from "@/lib/text";

export const MONEY_KINDS = [
  ["sales", "Coach sales"],
  ["fees", "Falcoon fees"],
];
export const STATUS = {
  new: ["wait", "Waiting for approval"],
  setup: ["wait", "Setting up"],
  live: ["good", "Live"],
  off: ["bad", "Off"],
  declined: ["", "Declined"],
};
export const PAYMENT = {
  paid: ["good", "Paid"],
  unpaid: ["wait", "Not paid"],
  refunded: ["", "Refunded"],
  due: ["wait", "Due"],
};

/** The coaches that came with Falcoon. The first one, "here", is the sample account. */
export const isSample = (coach) => !!(coach.sample || coach.here);

/** The same records with every sample coach, and their made-up money, left out. */
export function withoutSamples(state) {
  const hidden = new Set(state.coaches.filter(isSample).map((coach) => coach.id));
  const real = (list) => list.filter((entry) => !hidden.has(entry.coachId));
  return {
    ...state,
    coaches: state.coaches.filter((coach) => !hidden.has(coach.id)),
    clients: real(state.clients),
    sales: real(state.sales),
    fees: real(state.fees),
    log: real(state.log),
  };
}

export const newestFirst = (a, b) => (a.at < b.at ? 1 : -1);
export const typeOf = (coach) => (Types.T[coach.type ?? ""] ?? Types.T.nutrition).label;
export const townOf = (coach) => (coach.place ?? "").split(",")[0];
export const stepsLeft = (coach) => Admin.STEPS.filter(([key]) => !coach.steps?.[key]);
export const nameOf = (coach) => coach.name ?? "";

export function createAdminView(state, now) {
  const { TZ } = Admin;
  const day = (at) => Store.dayOf(typeof at === "number" ? at : Date.parse(at), TZ);
  const today = day(now);
  const midnight = (d) => Store.toTs(d, "00:00", TZ);
  const monthStart = midnight(addMonths(today, 0));

  function date(at) {
    if (!at) return "";
    const d = day(at);
    if (d === today) return "Today";
    if (d === Store.addDays(today, -1)) return "Yesterday";
    const year = d.slice(0, 4) !== today.slice(0, 4) ? { year: "numeric" } : {};
    return formatDay(d, { day: "numeric", month: "short", ...year });
  }

  const coachName = (id) => {
    const coach = Store.byId(state.coaches, id);
    return coach ? nameOf(coach) : "Removed coach";
  };
  const sales = (id) => state.sales.filter((sale) => !id || sale.coachId === id);
  const fees = (id) => state.fees.filter((fee) => !id || fee.coachId === id);
  const saleRows = (id) => sales(id).sort(newestFirst);
  const feeRows = (id) =>
    fees(id)
      .map((fee) => ({
        ...fee,
        fee: true,
        client: "",
        what: "Monthly fee",
        at: fee.paidAt || fee.at,
      }))
      .sort(newestFirst);
  const rowsOf = (kind, id) => (kind === "fees" ? feeRows(id) : saleRows(id));

  /** Money received between two moments. */
  const received = (kind, from, to, id) =>
    rowsOf(kind, id).reduce((sum, row) => {
      const at = Date.parse(row.at);
      return row.status === "paid" && at >= from && at < to ? sum + row.amount : sum;
    }, 0);
  const thisMonth = (id) => received("sales", monthStart, now + 1, id);

  /** This month against the same number of days last month. */
  function pace(kind, id) {
    const before = midnight(addMonths(today, -1));
    const current = received(kind, monthStart, now + 1, id);
    const last = received(kind, before, Math.min(monthStart, before + now + 1 - monthStart), id);
    const diff = Math.round((current - last) * 100) / 100;
    return {
      now: current,
      words: diff
        ? `${formatMoney(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than this point last month`
        : "Same as this point last month",
    };
  }
  const bars = (kind, period, id) =>
    periodBars(today, period, (from, to) => received(kind, midnight(from), midnight(to), id));
  function inPeriod(rows, period) {
    const [from, to] = periodRange(today, period);
    return rows.filter((row) => day(row.at) >= from && day(row.at) < to);
  }

  /** Live coaches who are missing out on bookings or money, and fees still to come in. */
  function needsLook() {
    const list = [];
    const longAgo = (at) => now - Date.parse(at) > 30 * Store.DAY;
    for (const coach of state.coaches) {
      if (coach.status !== "live") continue;
      const add = (what, detail) => list.push({ coachId: coach.id, what, detail });
      if (!coach.pays?.length)
        add("No way to take payment", "Clients can book but can’t pay online");
      const last = sales(coach.id).reduce(
        (latest, sale) => (sale.at > latest ? sale.at : latest),
        "",
      );
      if (longAgo(coach.liveAt) && (!last || longAgo(last))) {
        add("No sales for 30 days", last ? `Last one ${date(last)}` : "None yet");
      }
      if (coach.here && (!coach.pageOn || !coach.taking)) {
        add(coach.pageOn ? "Bookings paused" : "Page closed", "Switched off by the coach");
      }
    }
    for (const fee of state.fees) {
      if (fee.status !== "due") continue;
      list.push({
        coachId: fee.coachId,
        what: `${formatMoney(fee.amount)} fee due`,
        detail: `Since ${date(fee.at)}`,
      });
    }
    return list;
  }

  return {
    now,
    today,
    day,
    date,
    time: (at) => Store.timeOf(Date.parse(at), TZ),
    coachName,
    saleRows,
    feeRows,
    rowsOf,
    received,
    midnight,
    thisMonth,
    pace,
    bars,
    inPeriod,
    needsLook,
    clientsOf: (id) => state.clients.filter((client) => client.coachId === id),
    waiting: state.coaches
      .filter((coach) => coach.status === "new" || coach.status === "setup")
      .sort((a, b) => (a.joined < b.joined ? 1 : -1)),
  };
}
