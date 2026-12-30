export default function ProjectTechBadges({ items, max = items.length }) {
  const extra = items.length - max;
  return (
    <ul className="pj-tech" aria-label="Technologies">
      {items.slice(0, max).map((t) => <li key={t}>{t}</li>)}
      {extra > 0 && <li aria-label={`and ${extra} more`}>+{extra}</li>}
    </ul>
  );
}
