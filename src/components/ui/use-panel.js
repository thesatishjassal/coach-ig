"use client";

import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";

/** The panel that slides in over a screen. Moving to another screen closes it. */
export function usePanel() {
  const pathname = usePathname();
  const [opened, setOpened] = useState(null);
  const openPanel = useCallback((content) => setOpened({ content, path: pathname }), [pathname]);
  const closePanel = useCallback(() => setOpened(null), []);
  return { panel: opened?.path === pathname ? opened.content : null, openPanel, closePanel };
}
