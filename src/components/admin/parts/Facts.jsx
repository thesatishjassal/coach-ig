"use client";

export function Facts({ list, style }) {
  return (
    <dl className="facts" style={style}>
      {list
        .filter(([, value]) => value !== "" && value !== undefined && value !== null)
        .map(([label, value]) => (
          <div key={label} style={{ display: "contents" }}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}
