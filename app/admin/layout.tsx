import type { Metadata } from "next";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = {
  title: "Back office — PrivDrop",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-ink-700/60 bg-ink-900 md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-5 py-4 md:block">
          <Link href="/admin" className="font-display text-xl tracking-widest">
            PRIV<span className="text-blood-500">DROP</span>
            <span className="ml-2 rounded bg-ink-700 px-1.5 py-0.5 text-[10px] font-sans tracking-normal text-bone-300">
              ADMIN
            </span>
          </Link>
        </div>
        <AdminNav />
      </aside>
      <main className="flex-1 px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}
