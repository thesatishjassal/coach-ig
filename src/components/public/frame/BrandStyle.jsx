"use client";

import { brandCss } from "@/lib/brand";

/** The coach's brand colour. It's part of the page, so nothing changes colour while loading. */
export const BrandStyle = ({ colour }) => (
  <style dangerouslySetInnerHTML={{ __html: brandCss(colour) }} />
);
