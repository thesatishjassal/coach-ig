"use client";

import { Icon } from "@/components/ui/Icon";

export function TickList({ list }) {
  return (
    <ul className="inc">
      {list.map((line, index) => (
        <li key={index}>
          <Icon name="tick" />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}
