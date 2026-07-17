import { getCmsContent } from "@/lib/cms";

export default async function Marquee() {
  const { marquee } = await getCmsContent();
  const line = marquee.join("   •   ");
  return (
    <div className="overflow-hidden border-b border-border bg-accent-soft py-3">
      <div className="flex w-max animate-marquee gap-12 whitespace-nowrap text-sm font-medium text-accent motion-reduce:animate-none">
        <span>{line}</span>
        <span aria-hidden>{line}</span>
      </div>
    </div>
  );
}
