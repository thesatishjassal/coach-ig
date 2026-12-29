/** The server's time, for countdowns that end when the server says they do even if a phone's clock is wrong. */
let ahead = 0;

/** Every answer from the server carries its time, see src/api/http.js. */
export function syncClock(serverNow) {
  if (Number.isFinite(serverNow)) ahead = serverNow - Date.now();
}

export const serverTime = () => Date.now() + ahead;
