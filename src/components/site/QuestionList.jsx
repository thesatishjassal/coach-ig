export function QuestionList({ list }) {
  return (
    <div className="questions">
      {list.map(({ q, a }) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
