"use client";

export function Questions({ list }) {
  return (
    <div className="qs">
      {list.map((faq, index) => (
        <details key={index}>
          <summary>{faq.q}</summary>
          <p>{faq.a}</p>
        </details>
      ))}
    </div>
  );
}
