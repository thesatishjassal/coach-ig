/** The server's time, for countdowns that end when the server says they do even if a phone's clock is wrong. */
let skew = null;

export function syncClock(serverNow) {
  skew ??= serverNow - Date.now();
}

export const serverTime = () => Date.now() + (skew ?? 0);
