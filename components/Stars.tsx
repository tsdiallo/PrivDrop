export default function Stars({
  stars,
  count,
  size = "text-sm",
}: {
  stars: number;
  count?: number;
  size?: string;
}) {
  const full = Math.round(stars);
  return (
    <span className={`inline-flex items-center gap-1.5 ${size}`}>
      <span aria-hidden className="tracking-tight text-rating">
        {"★".repeat(full)}
        <span className="text-border-strong">{"★".repeat(5 - full)}</span>
      </span>
      <span className="sr-only">{stars} étoiles sur 5</span>
      <span className="text-text-muted">
        {stars.toLocaleString("fr-FR")}
        {count !== undefined && <span className="text-text-soft"> ({count})</span>}
      </span>
    </span>
  );
}
