"use client";

export function Steps({ list }) {
  return (
    <ol className="how">
      {list.map((step, index) => (
        <li key={index}>
          <h3>{step.q}</h3>
          <p>{step.a}</p>
        </li>
      ))}
    </ol>
  );
}
