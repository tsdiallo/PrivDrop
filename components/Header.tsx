import Link from "next/link";

const nav = [
  { href: "#best-sellers", label: "Best Sellers" },
  { href: "#categories", label: "Collections" },
  { href: "#histoire", label: "Notre histoire" },
  { href: "#club", label: "Club VIP" },
];

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-ink-700/60 bg-ink-950/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="font-display text-2xl tracking-widest">
          PRIV<span className="text-blood-500">DROP</span>
        </Link>
        <nav className="hidden gap-8 text-sm text-bone-300 md:flex">
          {nav.map((item) => (
            <a key={item.href} href={item.href} className="transition-colors hover:text-bone-100">
              {item.label}
            </a>
          ))}
        </nav>
        <a
          href="#best-sellers"
          className="rounded-full border border-gold-500/50 px-4 py-1.5 text-sm text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950"
        >
          Boutique
        </a>
      </div>
    </header>
  );
}
