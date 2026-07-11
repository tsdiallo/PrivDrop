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
      <span aria-hidden className="tracking-tight text-gold-400">
        {"★".repeat(full)}
        <span className="text-ink-700">{"★".repeat(5 - full)}</span>
      </span>
      <span className="sr-only">{stars} étoiles sur 5</span>
      <span className="text-bone-300">
        {stars.toLocaleString("fr-FR")}
        {count !== undefined && <span className="text-bone-300/60"> ({count})</span>}
      </span>
    </span>
  );
}
