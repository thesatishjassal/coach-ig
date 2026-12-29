"use client";

import { Icon } from "@/components/ui/Icon";

/** One line of a list: two lines of text you can tap, and something on the right. */
export function RowButton({ icon, title, sub, onClick, trailing }) {
  return (
    <li>
      <button className="tap" type="button" onClick={onClick}>
        {icon && (
          <span className="ico">
            <Icon name={icon} />
          </span>
        )}
        <span>
          <b>{title}</b>
          <span className="mute">{sub}</span>
        </span>
      </button>
      {trailing}
    </li>
  );
}
