"use client";

import { useSyncExternalStore } from "react";

export const THEMES = [
  ["light", "Light"],
  ["dark", "Dark"],
  ["auto", "Match device"],
];

const KEY = "falcoon-theme";
const CHANGED = "falcoon-theme-change";

function read() {
  try {
    const value = localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : "auto";
  } catch {
    return "auto";
  }
}

function paint() {
  const theme = read();
  const dark =
    theme === "dark" || (theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

export function setTheme(theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* private window: it lasts until the page closes */
  }
  paint();
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(onChange) {
  const device = matchMedia("(prefers-color-scheme: dark)");
  const update = () => {
    paint();
    onChange();
  };
  device.addEventListener("change", update);
  window.addEventListener("storage", update);
  window.addEventListener(CHANGED, onChange);
  return () => {
    device.removeEventListener("change", update);
    window.removeEventListener("storage", update);
    window.removeEventListener(CHANGED, onChange);
  };
}

/** Light, dark or match the device, remembered on each device. */
export const useTheme = () => useSyncExternalStore(subscribe, read, () => "auto");
