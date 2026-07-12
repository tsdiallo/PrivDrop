import { getCmsContent } from "@/lib/cms";

export default async function Marquee() {
  const { marquee } = await getCmsContent();
  const line = marquee.join("   ✦   ");
  return (
    <div className="overflow-hidden border-y border-ink-700/60 bg-ink-900 py-3">
      <div className="flex w-max animate-marquee gap-12 whitespace-nowrap text-sm tracking-wide text-bone-300 motion-reduce:animate-none">
        <span>{line}</span>
        <span aria-hidden>{line}</span>
      </div>
    </div>
  );
}
