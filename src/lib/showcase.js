/**
 * True on Vercel, where nothing can be saved: every copy of the server has its own temporary disk.
 * There Falcoon is a preview. It shows the sample coach, takes no sign-ups and connects to nothing.
 * Decided while building, in next.config.mjs.
 */
export const SHOWCASE = process.env.FALCOON_SHOWCASE === "1";
