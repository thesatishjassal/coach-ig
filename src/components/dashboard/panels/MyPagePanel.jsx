"use client";

import { PanelTop } from "../parts/PanelTop";
import { Preview } from "../Preview";

export function MyPagePanel() {
  return (
    <>
      <PanelTop title="My page" />
      <Preview size="phone" />
    </>
  );
}
