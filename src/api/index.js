/**
 * Every call the app makes to a server, by area. To add one, write it here, then use it in any component:
 *
 *   services: {
 *     list: (slug) => http.get(`/${slug}/api/services`),
 *     add: (slug, service) => http.post(`/${slug}/api/services`, service),
 *   },
 *
 *   const { data, loading, error } = useApi(() => api.services.list(slug), [slug]);
 */
import { http } from "./http";

export { ApiError } from "./http";
export { useApi, useSend } from "./use-api";

export const api = {
  /** Log in, sign up and passwords. Each answers with { go }, the address to open next. */
  auth: {
    login: (details) => http.post("/auth/login", details),
    register: (details) => http.post("/auth/register", details),
    forgot: (details) => http.post("/auth/forgot", details),
    reset: (details) => http.post("/auth/reset", details),
    password: (details) => http.post("/auth/password", details),
    admin: (details) => http.post("/auth/admin", details),
    sample: () => http.post("/auth/sample"),
    open: (slug) => http.post("/auth/open", { slug }),
    logout: () => http.post("/auth/logout"),
    adminLogout: () => http.post("/auth/adminlogout"),
  },

  /** The coach's dashboard. load() brings all their records, and each change answers with the new ones. */
  dashboard: {
    load: (slug) => http.get(`/${slug}/api/state`),
    act: (slug, action, payload) => http.post(`/${slug}/api/action`, { action, payload }),
    refund: (slug, id) => http.post(`/${slug}/api/refund`, { id }),
    retry: (slug, key) => http.post(`/${slug}/api/retry`, { key }),
  },

  /** Setup, and the coach's connections: Stripe, PayPal, Google, Zoom and the rest. */
  account: {
    load: (slug) => http.get(`/${slug}/api/me`),
    save: (slug, details) => http.post(`/${slug}/api/me`, details),
    connect: (slug, name, fields) => http.post(`/${slug}/api/connect`, { name, fields }),
    disconnect: (slug, name) => http.post(`/${slug}/api/disconnect`, { name }),
    practice: (slug, name) => http.post(`/${slug}/api/practice`, { name }),
  },

  /** The coach's public page and booking window. visitor marks the time this person is holding. */
  page: {
    load: (slug, visitor) => http.get(`/${slug}/api/page?t=${visitor}`),
    visit: (slug) => http.post(`/${slug}/api/stat`),
    hold: (slug, choice) => http.post(`/${slug}/api/hold`, choice),
    book: (slug, order) => http.post(`/${slug}/api/book`, order),
    payByCard: (slug, order) => http.post(`/${slug}/api/checkout`, order),
    paidByCard: (slug, id) => http.post(`/${slug}/api/paid`, { id }),
    payByPaypal: (slug, order) => http.post(`/${slug}/api/pporder`, order),
    paidByPaypal: (slug, id) => http.post(`/${slug}/api/pppaid`, { id }),
    review: (slug, review) => http.post(`/${slug}/api/review`, review),
  },

  /** The founder's dashboard. */
  founder: {
    load: () => http.get("/admin/api/state"),
    act: (action, payload) => http.post("/admin/api/action", { action, payload }),
  },
};
