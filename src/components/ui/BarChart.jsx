"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/text";

/** Income over time. Hover or focus a bar to read it. */
export function BarChart({ bars, currency, sparse, style, tipTop }) {
  const [active, setActive] = useState(null);
  const max = Math.max(1, ...bars.map((bar) => bar.value));
  const shown = active === null ? undefined : bars[active];
  const centre = active === null ? 0 : ((active + 0.5) / bars.length) * 100;

  return (
    <div className="chart" style={style}>
      <div className="bars">
        {bars.map((bar, index) => (
          <div
            key={bar.from}
            className="bar"
            tabIndex={0}
            role="img"
            aria-label={`${bar.title}: ${formatMoney(bar.value, currency)}`}
            onMouseEnter={() => setActive(index)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
          >
            <i style={{ height: `${bar.value ? Math.max(2, (bar.value / max) * 100) : 0}%` }} />
          </div>
        ))}
      </div>
      <div className="xs" aria-hidden="true">
        {bars.map((bar) => (
          <span key={bar.from} className={`num ${bar.key ? "k" : ""}`}>
            {!sparse || bar.key ? bar.label : ""}
          </span>
        ))}
      </div>
      {shown && (
        <div
          className="tip num"
          style={{ left: `clamp(90px, ${centre}%, calc(100% - 90px))`, top: tipTop }}
        >
          {shown.title}, {formatMoney(shown.value, currency)}
        </div>
      )}
    </div>
  );
}
