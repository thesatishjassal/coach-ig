/** What every component test starts with. */
import { cleanup, configure } from "@testing-library/react";
import { afterEach, vi } from "vitest";

/* how long to wait for something to appear, long enough for a busy build machine */
configure({ asyncUtilTimeout: 10_000 });

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/* the pretend browser doesn't open a <dialog>, or scroll */
HTMLDialogElement.prototype.showModal ??= function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function close() {
  this.open = false;
  this.dispatchEvent(new Event("close"));
};
window.scrollTo = () => {};
window.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
